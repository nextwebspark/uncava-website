/**
 * Copies the app's published contracts into the docs — the public API's OpenAPI document and the MCP
 * server's tool list — and writes the API reference pages from the document. Run it by hand when the
 * app changes either one:
 *
 *   node scripts/sync-developer-contracts.mjs [path to an app-lightmove checkout]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { renderApiReference } from './lib/api-reference.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const APP = resolve(process.argv[2] ?? join(ROOT, '../app-lightmove'));

const spec = JSON.parse(readFileSync(join(APP, 'docs/public-api/openapi.json'), 'utf8'));
// The app's own description predates writes and repeats the guides; the docs pages are the guide.
spec.info.description =
  'JSON access to a workspace’s positions, their companies and their executives. ' +
  'Start with the guides: https://uncava.com/docs/developers/overview';
writeFileSync(
  join(ROOT, 'public/docs/developers/openapi.json'),
  `${JSON.stringify(spec, null, 2)}\n`,
);

for (const [file, source] of renderApiReference(spec)) {
  writeFileSync(join(ROOT, 'src/content/docs/docs/developers', file), source);
}

const tools = JSON.parse(readFileSync(join(APP, 'docs/mcp/tools.json'), 'utf8'));
writeFileSync(
  join(ROOT, 'src/data/developers/mcp-tools.json'),
  `${JSON.stringify(tools, null, 2)}\n`,
);

console.warn(
  `Copied ${Object.keys(spec.paths).length} API paths and ${tools.length} MCP tools from ${APP}`,
);
