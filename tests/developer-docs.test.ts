import { spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderApiReference } from '../scripts/lib/api-reference.mjs';

const DEVELOPERS = 'src/content/docs/docs/developers';
const page = (name: string) => readFileSync(join(DEVELOPERS, `${name}.md`), 'utf8');

interface McpTool {
  name: string;
  annotations: { readOnlyHint: boolean };
}

const tools = JSON.parse(readFileSync('src/data/developers/mcp-tools.json', 'utf8')) as McpTool[];
const spec = JSON.parse(readFileSync('public/docs/developers/openapi.json', 'utf8')) as {
  openapi: string;
  info: { description: string };
  paths: Record<string, unknown>;
};

function toolsUnder(markdown: string, heading: string): string[] {
  const section = markdown.split(`## ${heading}`)[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(/^\|\s*`(uncava_[a-z_]+)`\s*\|/gm)].map((match) => match[1] ?? '');
}

describe('MCP tools page', () => {
  const markdown = page('mcp-tools');

  it('lists every read-only tool the server offers under the tools that read', () => {
    const reads = tools.filter((tool) => tool.annotations.readOnlyHint).map((tool) => tool.name);
    expect(toolsUnder(markdown, 'Tools that read').sort()).toEqual(reads.sort());
  });

  it('lists every other tool under the tools that change data', () => {
    const writes = tools.filter((tool) => !tool.annotations.readOnlyHint).map((tool) => tool.name);
    expect(toolsUnder(markdown, 'Tools that change data').sort()).toEqual(writes.sort());
  });
});

describe('published OpenAPI document', () => {
  it('is OpenAPI 3.1 for the public API alone, pointing readers to the guides', () => {
    expect(spec.openapi).toMatch(/^3\.1\./);
    expect(Object.keys(spec.paths).every((path) => path.startsWith('/api/v1/public/'))).toBe(true);
    expect(spec.info.description).toContain('uncava.com/docs/developers/overview');
  });
});

describe('API reference pages', () => {
  it('match the published OpenAPI document; rerun the sync script after it changes', () => {
    for (const [file, source] of renderApiReference(spec)) {
      expect(readFileSync(join(DEVELOPERS, file), 'utf8'), file).toBe(source);
    }
  });

  it('cover every route in the document exactly once', () => {
    const rendered = [...renderApiReference(spec).values()].join('\n');
    for (const [path, item] of Object.entries(spec.paths)) {
      for (const method of Object.keys(item as object)) {
        const line = `\n${method.toUpperCase()} ${path}\n`;
        expect(rendered.split(line).length - 1, line).toBe(1);
      }
    }
  });
});

/** The test vector published on the verify page, read back from its tables and body block. */
function publishedVector(markdown: string) {
  const cell = (label: string) =>
    new RegExp(`\\|\\s*${label}\\s*\\|\\s*\`([^\`]+)\`\\s*\\|`).exec(markdown)?.[1] ?? '';
  const body = /The body, exactly[^\n]*\n\n```text\n(.*)\n```/.exec(markdown)?.[1] ?? '';
  return {
    secret: cell('Secret'),
    id: cell('`webhook-id`'),
    timestamp: cell('`webhook-timestamp`'),
    signature: cell('`webhook-signature`'),
    body,
  };
}

const codeBlock = (markdown: string, lang: string) =>
  new RegExp(`\`\`\`${lang}\\n([\\s\\S]*?)\\n\`\`\``).exec(markdown)?.[1] ?? '';

const hasRuntime = (command: string) =>
  spawnSync(command, ['--version'], { encoding: 'utf8' }).status === 0;

describe('webhook signature samples', () => {
  const markdown = page('verify-signatures');
  const vector = publishedVector(markdown);
  const now = Number(vector.timestamp);
  const cases = [
    { name: 'accepts the published message', body: vector.body, now, accepted: true },
    {
      name: 'refuses a changed body',
      body: vector.body.replace('webhook', 'Webhook'),
      now,
      accepted: false,
    },
    { name: 'refuses an old message', body: vector.body, now: now + 600, accepted: false },
  ];
  const headers = {
    'webhook-id': vector.id,
    'webhook-timestamp': vector.timestamp,
    'webhook-signature': vector.signature,
  };
  const directory = mkdtempSync(join(tmpdir(), 'webhook-samples-'));

  it('publishes a vector signed the way Uncava signs', () => {
    const key = Buffer.from(vector.secret.slice('whsec_'.length), 'base64');
    const signature = createHmac('sha256', key)
      .update(`${vector.id}.${vector.timestamp}.${vector.body}`)
      .digest('base64');
    expect(key).toHaveLength(32);
    expect(vector.signature).toBe(`v1,${signature}`);
  });

  it('Node.js sample', async () => {
    const file = join(directory, 'verify.mjs');
    writeFileSync(file, codeBlock(markdown, 'js'));
    const { verifyWebhook } = (await import(pathToFileURL(file).href)) as {
      verifyWebhook: (s: string, h: object, b: string, n: number) => boolean;
    };
    for (const sample of cases) {
      expect(verifyWebhook(vector.secret, headers, sample.body, sample.now), sample.name).toBe(
        sample.accepted,
      );
    }
  });

  it.skipIf(!hasRuntime('python3'))('Python sample', () => {
    const harness = `${codeBlock(markdown, 'python')}

import json, sys
vector = json.loads(sys.argv[1])
for case in vector["cases"]:
    print(verify_webhook(vector["secret"], vector["headers"], case["body"].encode(), case["now"]))
`;
    const file = join(directory, 'verify.py');
    writeFileSync(file, harness);
    const run = spawnSync(
      'python3',
      ['-I', file, JSON.stringify({ secret: vector.secret, headers, cases })],
      { encoding: 'utf8' },
    );
    expect(run.stderr).toBe('');
    expect(run.stdout.trim().split('\n')).toEqual(
      cases.map((sample) => (sample.accepted ? 'True' : 'False')),
    );
  });

  it.skipIf(!hasRuntime('javac'))('Java sample', () => {
    writeFileSync(join(directory, 'WebhookVerifier.java'), codeBlock(markdown, 'java'));
    const calls = cases
      .map(
        (sample) =>
          `System.out.println(WebhookVerifier.verify(${JSON.stringify(vector.secret)}, headers, ${JSON.stringify(sample.body)}.getBytes(java.nio.charset.StandardCharsets.UTF_8), ${sample.now}L));`,
      )
      .join('\n');
    writeFileSync(
      join(directory, 'Main.java'),
      `public class Main { public static void main(String[] args) {
        java.util.Map<String, String> headers = java.util.Map.of(
          "webhook-id", ${JSON.stringify(vector.id)},
          "webhook-timestamp", ${JSON.stringify(vector.timestamp)},
          "webhook-signature", ${JSON.stringify(vector.signature)});
        ${calls}
      } }`,
    );
    const compile = spawnSync('javac', ['-d', directory, 'WebhookVerifier.java', 'Main.java'], {
      cwd: directory,
      encoding: 'utf8',
    });
    expect(compile.status, compile.stderr).toBe(0);
    const run = spawnSync('java', ['-cp', directory, 'Main'], { encoding: 'utf8' });
    expect(run.stdout.trim().split('\n')).toEqual(cases.map((sample) => String(sample.accepted)));
  });
});
