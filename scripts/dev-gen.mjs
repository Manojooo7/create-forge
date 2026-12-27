#!/usr/bin/env node
/**
 * dev-gen
 * Local test harness for the generator: calls generateProject() directly
 * with a hardcoded config, skipping the interactive @inquirer/prompts flow
 * entirely (that's still the only way to exercise CRUD entity/field
 * authoring itself - see bin/index.js for that). Each preset below covers a
 * corner of the matrix (Vite vs Next, table vs card, offset vs cursor,
 * modular vs atomic, relation fields) so a generator/template change can be
 * smoke-tested across all of them in one run without babysitting prompts.
 *
 * Usage:
 *   node scripts/dev-gen.mjs list              # show available presets
 *   node scripts/dev-gen.mjs vite-table         # generate one preset
 *   node scripts/dev-gen.mjs all                # generate every preset
 *
 * Output lands in .dev-gen/<preset>/ (gitignored, re-created fresh on every
 * run). Then, per generated project:
 *   cd .dev-gen/<preset> && npm install && npx tsc --noEmit && npm run build && npm run dev
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'fs-extra';

import { generateProject } from '../src/core/generate.js';
import { findCrudPreset } from '../src/core/crudPrompts.js';

// CRUD_PRESETS entries key off `key` (matching promptCrudEntity's own use of
// `preset.key` as the entity name), not `name` - entityResolver requires
// `name`, so spreading a preset directly would silently produce an entity
// with no name. This is the one place that translation happens.
function withPreset(key, overrides) {
  const preset = findCrudPreset(key);
  if (!preset) throw new Error(`No CRUD preset named "${key}"`);
  return { ...preset, name: preset.key, ...overrides };
}

const REPO_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT_DIR = path.join(REPO_ROOT, '.dev-gen');

// Shared base - every preset overrides only what it needs to.
const BASE = {
  pm: 'npm',
  language: 'typescript',
  folderStructure: 'modular',
  stateManagement: 'zustand',
  apiClient: true,
  tanstackQuery: true,
  forms: true,
  tailwind: true,
  shadcn: true,
};

const OPS_FIELDS = [
  { name: 'title', type: 'string' },
  { name: 'notes', type: 'string' },
  { name: 'total', type: 'number' },
  { name: 'active', type: 'boolean' },
  { name: 'kind', type: 'enum', values: ['a', 'b'] },
  { name: 'createdAt', type: 'date' },
];

function opsEntities() {
  return [
    ['list'],
    ['get'],
    ['create'],
    ['update'],
    ['delete'],
    ['list', 'get'],
    ['list', 'create'],
    ['get', 'update'],
    ['list', 'update', 'delete'],
    ['list', 'get', 'create', 'update', 'delete'],
  ].map((ops, i) => {
    const name = ops.map((op, j) => (j ? op[0].toUpperCase() + op.slice(1) : op)).join('') + 'Item';
    return {
      name,
      plural: `${name}s`,
      ops,
      pagination: i % 2 ? 'cursor' : 'offset',
      listView: i % 3 ? 'card' : 'table',
      fields: OPS_FIELDS,
    };
  });
}

const PRESETS = {
  'vite-table': {
    ...BASE,
    bundler: 'vite',
    crudEntities: [withPreset('task', { pagination: 'offset', listView: 'table' })],
  },

  'vite-card': {
    ...BASE,
    bundler: 'vite',
    // No curated mockData here on purpose - exercises resolveMockRows()'s
    // generic per-field-type synthesis path instead of the preset path.
    crudEntities: [
      {
        name: 'note',
        plural: 'notes',
        pagination: 'offset',
        listView: 'card',
        fields: [
          { name: 'title', type: 'string' },
          { name: 'content', type: 'string' },
          { name: 'pinned', type: 'boolean' },
        ],
      },
    ],
  },

  'vite-cursor': {
    ...BASE,
    bundler: 'vite',
    crudEntities: [
      {
        name: 'post',
        plural: 'posts',
        pagination: 'cursor',
        listView: 'table',
        fields: [
          { name: 'title', type: 'string' },
          { name: 'content', type: 'string' },
          { name: 'publishedAt', type: 'date' },
        ],
      },
    ],
  },

  'next-app-table': {
    ...BASE,
    bundler: 'next',
    router: 'app',
    crudEntities: [withPreset('product', { pagination: 'offset', listView: 'table' })],
  },

  'next-pages-card': {
    ...BASE,
    bundler: 'next',
    router: 'pages',
    crudEntities: [withPreset('customer', { pagination: 'offset', listView: 'card' })],
  },

  'atomic-vite': {
    ...BASE,
    bundler: 'vite',
    folderStructure: 'atomic',
    // customer + order together exercises the relation field (order -> customer)
    // across two real entities in the same project, not just in isolation.
    crudEntities: [
      withPreset('customer', { pagination: 'offset', listView: 'table' }),
      withPreset('order', { pagination: 'offset', listView: 'table' }),
    ],
  },

  // À la carte operations: every combination that changes which files exist,
  // side by side in one project per routing style.
  'vite-ops': { ...BASE, bundler: 'vite', crudEntities: opsEntities() },
  'next-app-ops': { ...BASE, bundler: 'next', router: 'app', folderStructure: 'atomic', crudEntities: opsEntities() },
  'next-pages-ops': { ...BASE, bundler: 'next', router: 'pages', crudEntities: opsEntities() },
  'vite-ops-js': { ...BASE, bundler: 'vite', language: 'javascript', crudEntities: opsEntities() },
  // No list page anywhere, and no forms addon: read-only must not need it.
  'vite-get-only': {
    ...BASE,
    bundler: 'vite',
    forms: false,
    crudEntities: [{ name: 'report', plural: 'reports', ops: ['get'], fields: OPS_FIELDS }],
  },
};

function printUsage() {
  console.log('Available presets:');
  for (const [name, config] of Object.entries(PRESETS)) {
    const entities = config.crudEntities.map((e) => e.name).join(', ');
    console.log(`  ${name.padEnd(18)} ${config.bundler}${config.router ? '/' + config.router : ''}, ${config.folderStructure}, entities: ${entities}`);
  }
  console.log('\nUsage: node scripts/dev-gen.mjs <preset|all|list>');
}

async function generateOne(name) {
  const config = PRESETS[name];
  if (!config) {
    console.error(`Unknown preset "${name}".\n`);
    printUsage();
    process.exitCode = 1;
    return;
  }

  const projectRoot = path.join(OUT_DIR, name);
  await fs.remove(projectRoot); // fresh regen every run - generateProject refuses non-empty dirs

  await generateProject({ ...config, projectName: projectRoot });

  console.log(`\n✓ ${name} -> ${path.relative(REPO_ROOT, projectRoot)}`);
  console.log(`  cd ${path.relative(REPO_ROOT, projectRoot)} && npm install && npx tsc --noEmit && npm run build && npm run dev`);
}

const arg = process.argv[2];

if (!arg || arg === 'list') {
  printUsage();
} else if (arg === 'all') {
  for (const name of Object.keys(PRESETS)) {
    await generateOne(name);
  }
} else {
  await generateOne(arg);
}
