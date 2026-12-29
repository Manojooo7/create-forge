/**
 * crudFiles
 * Writes resource modules (PLAN.md §7f/§7m). Each selected operation brings
 * its own files and its own fragments of the shared ones; everything is
 * placed through the existing PathResolver logical types, so Modular/Atomic
 * falls out for free. DataTable is a fixed-location component written once
 * per project, regardless of how many entities use it.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { composeOps } from './composeOps.js';
import { resolveEntity } from './entityResolver.js';
import { entityOps, needsDataTable, needsForm, requiredAddons } from './operations.js';
import { writeRenderedFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates');
const CRUD_TEMPLATES_DIR = path.join(TEMPLATES_DIR, 'crud');
const OPS_TEMPLATES_DIR = path.join(CRUD_TEMPLATES_DIR, 'ops');
const CORE_COMPONENTS_DIR = path.join(TEMPLATES_DIR, 'core/components');

const DATA_TABLE_FILES = {
  'data-table': 'DataTable',
  'data-table-column-header': 'data-table-column-header',
  'data-table-pagination': 'data-table-pagination',
  'data-table-view-options': 'data-table-view-options',
};

// File descriptors: `type` is a PathResolver logical type (or `route` for a
// RouterResolver path), `name` the file name for types that need one, `when`
// an optional condition, and `slots` the per-operation fragments to compose.
const component = (template, suffix, extra) => ({
  template,
  type: 'component',
  name: (entity) => `${entity.pascalName}${suffix}`,
  ...extra,
});

/** Files several operations contribute to. */
const SHARED_FILES = [
  { template: 'service.ts.ejs', type: 'service', slots: { service: '\n' } },
  {
    template: 'hook.ts.ejs',
    type: 'hook',
    name: (entity) => `use${entity.pascalName}`,
    slots: { keys: '', hook: '\n' },
  },
  // Interfaces only: nothing is left of it once types are stripped.
  { template: 'types.ts.ejs', type: 'types', slots: { types: '\n' }, when: (_entity, context) => context.isTypeScript },
  { template: 'validation.ts.ejs', type: 'validation', when: (entity) => needsForm(entity.ops) },
  component('Form.tsx.ejs', 'Form', { when: (entity) => needsForm(entity.ops) }),
  component('RowActions.tsx.ejs', 'RowActions', {
    slots: { 'row-setup': '', 'row-menu': '', 'row-overlay': '\n' },
    when: (entity) => entity.hasRowActions,
  }),
];

/** Files that belong to exactly one operation. */
const OP_FILES = {
  list: [
    { template: 'ops/list/columns.tsx.ejs', type: 'columns', when: (entity) => entity.listView !== 'card' },
    component('ops/list/CardGrid.tsx.ejs', 'CardGrid', { when: (entity) => entity.listView === 'card' }),
    { template: 'ops/list/filters.tsx.ejs', type: 'filters', when: (entity) => entity.hasFilters },
    { template: 'ops/list/mock.ts.ejs', type: 'mock' },
    { template: 'ops/list/store.ts.ejs', type: 'store' },
    component('ops/list/ListPage.tsx.ejs', 'ListPage', { slots: { 'list-header': '' } }),
    { template: 'ops/list/page.tsx.ejs', type: 'route', route: (entity) => entity.plural },
  ],
  get: [
    component('ops/get/DetailPage.tsx.ejs', 'DetailPage'),
    ...['vite', 'next-app', 'next-pages'].map((routing) => ({
      template: `ops/get/page.${routing}.tsx.ejs`,
      type: 'route',
      route: (entity) => `${entity.plural}/[id]`,
      when: (_entity, context) => routing === (context.bundler === 'next' ? `next-${context.router}` : 'vite'),
    })),
  ],
  create: [component('ops/create/CreateDialog.tsx.ejs', 'CreateDialog')],
  update: [component('ops/update/EditDialog.tsx.ejs', 'EditDialog')],
  delete: [],
};

/**
 * Throw when the project lacks an addon the selected operations import.
 * @param {string[]} ops
 * @param {object} flags - anything carrying the addon booleans (render context or manifest)
 */
export function assertRequiredAddons(ops, flags) {
  const missing = requiredAddons(ops).filter((flag) => !flags[flag]);
  if (missing.length) {
    throw new Error(
      `The selected operations (${ops.join(', ')}) require the following addon(s) to be enabled: ${missing.join(', ')}. ` +
        'Generated modules import these directly - scaffold the project with them enabled.'
    );
  }
}

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 * @param {object[]} entities - minimal+inferred entity configs (PLAN.md §7f)
 */
export async function writeCrudEntities(projectRoot, context, entities = []) {
  for (const entityConfig of entities) {
    assertRequiredAddons(entityOps(entityConfig), context);
  }

  if (entities.some(needsDataTable)) {
    await writeDataTable(projectRoot, context);
  }

  for (const entityConfig of entities) {
    await writeCrudEntity(projectRoot, context, entityConfig);
  }
}

/**
 * Fixed-location `@tanstack/react-table` wrapper (PLAN.md §7f), written once
 * per project. Pure function of `context`, so re-writing it when a later
 * `resource` run adds the first table view is harmless and idempotent.
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context
 */
export async function writeDataTable(projectRoot, context) {
  for (const [logicalType, template] of Object.entries(DATA_TABLE_FILES)) {
    await writeRenderedFile(
      projectRoot,
      path.join(CORE_COMPONENTS_DIR, `${template}.tsx.ejs`),
      `src/${context.path(logicalType)}.tsx`,
      context
    );
  }
}

/**
 * Write one entity's module: the shared files plus those of each selected
 * operation. Used by both scaffold-time generation and the `resource`
 * command (PLAN.md §7f - one core implementation, two entry points).
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context
 * @param {object} entityConfig - minimal+inferred entity config
 */
export async function writeCrudEntity(projectRoot, context, entityConfig) {
  const entity = resolveEntity(entityConfig);
  const entityContext = { ...context, entity };
  const files = [...SHARED_FILES, ...entity.ops.flatMap((op) => OP_FILES[op])];

  for (const file of files) {
    if (file.when && !file.when(entity, context)) continue;

    const composed = file.slots ? await composeOps(OPS_TEMPLATES_DIR, entityContext, file.slots) : {};
    const outputPath =
      file.type === 'route'
        ? context.routePath(file.route(entity))
        : context.path(file.type, { feature: entity.name, name: file.name?.(entity) });
    const extension = file.template.endsWith('.tsx.ejs') ? 'tsx' : 'ts';

    await writeRenderedFile(
      projectRoot,
      path.join(CRUD_TEMPLATES_DIR, file.template),
      `src/${outputPath}.${extension}`,
      { ...entityContext, ...composed }
    );
  }
}
