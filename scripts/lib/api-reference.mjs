/**
 * Renders the public API's OpenAPI document as docs pages: one page per group of tags, and one for
 * the objects they answer. Plain Markdown, so the reference gets the docs' search, Markdown copies,
 * OG images and zero-JavaScript pages like every other page.
 */

export const API_REFERENCE_PAGES = [
  {
    file: 'api-positions.md',
    title: 'API reference: positions',
    description:
      'Every Uncava API route for the calling key, positions, a position’s brief, summary and whole stages, and links into Uncava, with parameters.',
    keywords: [
      'projects endpoint',
      'universe',
      'summary',
      'brief',
      'report',
      'statuses',
      'links',
      'GET /projects',
    ],
    tags: ['Key', 'Projects', 'Universe', 'Lookups', 'Links'],
  },
  {
    file: 'api-companies.md',
    title: 'API reference: companies',
    description:
      'Every Uncava API route for a position’s companies and the market: listing, reading, adding, moving stage, and the companies to leave out.',
    keywords: ['companies endpoint', 'market search', 'stage', 'exclusions', 'GET /companies'],
    tags: ['Companies'],
  },
  {
    file: 'api-executives.md',
    title: 'API reference: executives',
    description:
      'Every Uncava API route for a position’s executives: listing, reading, adding, changing status and stage, reasons for leaving, and removing.',
    keywords: ['candidates endpoint', 'status', 'pipeline', 'exit reasons', 'GET /candidates'],
    tags: ['Candidates'],
  },
  {
    file: 'api-notes-tasks-documents.md',
    title: 'API reference: notes, tasks, documents',
    description:
      'Every Uncava API route for the notes on companies and executives, executives’ tasks and their documents, with parameters and answers.',
    keywords: ['notes endpoint', 'tasks endpoint', 'documents endpoint', 'CV upload'],
    tags: ['Notes', 'Tasks', 'Documents'],
  },
  {
    file: 'api-meetings.md',
    title: 'API reference: meetings',
    description:
      'Every Uncava API route for calls with executives: finding free times on your calendar, booking, moving and cancelling, with parameters and answers.',
    keywords: ['meetings endpoint', 'book a call', 'calendar', 'free times', 'invite'],
    tags: ['Meetings'],
  },
  {
    file: 'api-columns-and-tags.md',
    title: 'API reference: columns and people',
    description:
      'Every Uncava API route for a position’s own columns and the talent pool’s people: tags, owners and do not contact, with parameters and answers.',
    keywords: [
      'custom columns',
      'custom fields',
      'talent pool tags',
      'person owner',
      'do not contact',
      'people endpoint',
    ],
    tags: ['Columns', 'People'],
  },
];

export const API_OBJECTS_PAGE = {
  file: 'api-objects.md',
  title: 'API reference: objects',
  description:
    'Every object the Uncava API sends and accepts, field by field: positions, companies, executives, notes, tasks, documents, problems and more.',
  keywords: ['schemas', 'data model', 'JSON fields', 'response objects'],
};

const FIRST_ORDER = 8;
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const GENERATED_NOTICE =
  '<!-- Generated from public/docs/developers/openapi.json by scripts/sync-developer-contracts.mjs. Do not edit by hand. -->';

const cell = (text) =>
  String(text ?? '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();

const refName = (ref) => ref.split('/').pop();

/** springdoc's rendering of an untyped JSON answer: Jackson's own node API, not the answer's shape. */
const UNTYPED = 'JsonNode';

const anchorOf = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .trim()
    .replace(/ +/g, '-');

function typeOf(schema) {
  if (!schema) return '';
  if (schema.$ref) {
    const name = refName(schema.$ref);
    if (name === UNTYPED) return 'JSON';
    return `[${name}](/docs/developers/api-objects#${anchorOf(name)})`;
  }
  if (schema.enum) return schema.enum.map((value) => `\`${value}\``).join(', ');
  if (schema.type === 'array') return `${typeOf(schema.items)} list`;
  const types = Array.isArray(schema.type)
    ? schema.type.filter((t) => t !== 'null')
    : [schema.type];
  const base = schema.oneOf || schema.anyOf ? 'one of several' : (types[0] ?? 'object');
  return schema.format ? `${base} (${schema.format})` : base;
}

function limitsOf(schema) {
  if (!schema) return '';
  const parts = [];
  if (schema.default !== undefined) parts.push(`default ${schema.default}`);
  if (schema.minimum !== undefined) parts.push(`min ${schema.minimum}`);
  if (schema.maximum !== undefined) parts.push(`max ${schema.maximum}`);
  if (schema.maxLength !== undefined) parts.push(`up to ${schema.maxLength} characters`);
  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

function frontmatter({ title, description, keywords }, order) {
  return [
    '---',
    `title: '${title}'`,
    `description: '${description.replace(/'/g, "''")}'`,
    'keywords:',
    ...keywords.map((keyword) => `  - '${keyword}'`),
    'sidebar:',
    `  order: ${order}`,
    '---',
  ].join('\n');
}

function operationsFor(spec, tags) {
  return Object.entries(spec.paths).flatMap(([path, item]) =>
    METHODS.filter((method) => item[method] && tags.includes(item[method].tags?.[0])).map(
      (method) => ({ path, method, operation: item[method] }),
    ),
  );
}

function renderOperation({ path, method, operation }) {
  const lines = [
    `## ${operation.summary}`,
    '',
    '```http',
    `${method.toUpperCase()} ${path}`,
    '```',
    '',
  ];
  if (operation.description) lines.push(operation.description.trim(), '');

  const parameters = operation.parameters ?? [];
  if (parameters.length > 0) {
    lines.push(
      '| Parameter | In | Type | Required | Description |',
      '| --- | --- | --- | --- | --- |',
    );
    for (const parameter of parameters) {
      lines.push(
        `| \`${parameter.name}\` | ${parameter.in} | ${cell(typeOf(parameter.schema) + limitsOf(parameter.schema))} | ${parameter.required ? 'yes' : 'no'} | ${cell(parameter.description)} |`,
      );
    }
    lines.push('');
  }

  const body = operation.requestBody?.content;
  if (body) {
    const [mediaType, media] = Object.entries(body)[0];
    lines.push(`**Body** (\`${mediaType}\`): ${typeOf(media.schema)}`, '');
  }

  lines.push('| Answer | When | Body |', '| --- | --- | --- |');
  for (const [status, response] of Object.entries(operation.responses ?? {})) {
    const media = Object.values(response.content ?? {})[0];
    lines.push(`| ${status} | ${cell(response.description)} | ${cell(typeOf(media?.schema))} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function renderObject(name, schema) {
  const lines = [`## ${name}`, ''];
  if (schema.description) lines.push(schema.description.trim(), '');
  const properties = Object.entries(schema.properties ?? {});
  if (properties.length === 0) {
    lines.push(schema.enum ? `One of ${typeOf(schema)}.` : 'Any JSON value.', '');
    return lines.join('\n');
  }
  const required = new Set(schema.required ?? []);
  lines.push('| Field | Type | Always present | Description |', '| --- | --- | --- | --- |');
  for (const [field, property] of properties) {
    lines.push(
      `| \`${field}\` | ${cell(typeOf(property) + limitsOf(property))} | ${required.has(field) ? 'yes' : 'no'} | ${cell(property.description)} |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

/** @returns {Map<string, string>} file name → page source */
export function renderApiReference(spec) {
  const pages = new Map();
  API_REFERENCE_PAGES.forEach((page, index) => {
    const operations = operationsFor(spec, page.tags);
    const topic = page.title.replace('API reference: ', '');
    const intro = [
      `Every route for ${topic}, with its parameters and answers.`,
      '',
      `Base address: \`${spec.servers?.[0]?.url ?? ''}\`. Every route needs \`Authorization: Bearer <key>\`; see [Authentication and API keys](/docs/developers/authentication). Errors are described on [API errors](/docs/developers/errors).`,
      '',
    ];
    pages.set(
      page.file,
      [
        frontmatter(page, FIRST_ORDER + index),
        '',
        GENERATED_NOTICE,
        '',
        ...intro,
        ...operations.map(renderOperation),
      ]
        .join('\n')
        .trimEnd() + '\n',
    );
  });

  const objects = Object.entries(spec.components?.schemas ?? {}).filter(
    ([name]) => name !== UNTYPED,
  );
  pages.set(
    API_OBJECTS_PAGE.file,
    [
      frontmatter(API_OBJECTS_PAGE, FIRST_ORDER + API_REFERENCE_PAGES.length),
      '',
      GENERATED_NOTICE,
      '',
      'Every object the API sends and accepts, field by field.',
      '',
      'Fields that are not always present can be `null`. Ignore fields you do not know: new ones can be added within `v1`.',
      '',
      ...objects.map(([name, schema]) => renderObject(name, schema)),
    ]
      .join('\n')
      .trimEnd() + '\n',
  );
  return pages;
}
