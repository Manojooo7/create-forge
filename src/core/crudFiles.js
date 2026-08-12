/**
 * crudFiles
 * Writes CRUD entity modules (PLAN.md §7f): validation/types/service/hook/
 * mock/filters/component/store, plus either `columns` (table view) or a
 * `CardGrid` component (card view), all routed through the existing
 * PathResolver logical types - Modular/Atomic placement falls out for free,
 * no new placement logic. DataTable is a fixed-location component written
 * once per project, regardless of how many entities use it.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveEntity } from './entityResolver.js';
import { writeRenderedFile } from './templateWriter.js';

const CRUD_TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/crud');
const CORE_TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/core');

// Generated CRUD modules import react-query hooks, the apiClient/axios
// layer, react-hook-form+zod, and shadcn components directly - these addons
// aren't optional once any CRUD entity is configured. Exported so `add:crud`
// (src/core/addCrud.js, §7j) can check the same requirement against a
// project's manifest before prompting, instead of duplicating the list.
export const REQUIRED_ADDONS = ['tanstackQuery', 'apiClient', 'forms', 'shadcn'];

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 * @param {object[]} entities - minimal+inferred entity configs (PLAN.md §7f)
 */
export async function writeCrudEntities(projectRoot, context, entities = []) {
  if (!entities.length) {
    return;
  }

  const missing = REQUIRED_ADDONS.filter((flag) => !context[flag]);
  if (missing.length) {
    throw new Error(
      `CRUD entities require the following addon(s) to be enabled: ${missing.join(', ')}. ` +
        'Generated CRUD modules import react-query hooks, the apiClient/axios layer, ' +
        'react-hook-form+zod, and shadcn components directly.'
    );
  }

  const needsDataTable = entities.some((entityConfig) => (entityConfig.listView ?? 'table') !== 'card');
  if (needsDataTable) {
    await writeDataTable(projectRoot, context);
  }

  for (const entityConfig of entities) {
    await writeCrudEntity(projectRoot, context, entityConfig);
  }
}

/**
 * Fixed-location `@tanstack/react-table` wrapper (PLAN.md §7f), written once
 * per project regardless of how many CRUD entities use it. Pure function of
 * `context` (only reads `importPath`), so re-writing it later - e.g. when
 * `add:crud` (§7j) adds the first table-view entity to a project scaffolded
 * with none - is harmless and idempotent; no existence check needed.
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context
 */
export async function writeDataTable(projectRoot, context) {
  await writeRenderedFile(
    projectRoot,
    path.join(CORE_TEMPLATES_DIR, 'components/DataTable.tsx.ejs'),
    `src/${context.path('data-table')}.tsx`,
    context
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CORE_TEMPLATES_DIR, 'components/data-table-column-header.tsx.ejs'),
    `src/${context.path('data-table-column-header')}.tsx`,
    context
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CORE_TEMPLATES_DIR, 'components/data-table-pagination.tsx.ejs'),
    `src/${context.path('data-table-pagination')}.tsx`,
    context
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CORE_TEMPLATES_DIR, 'components/data-table-view-options.tsx.ejs'),
    `src/${context.path('data-table-view-options')}.tsx`,
    context
  );
}

/**
 * Write one entity's module. Shared by scaffold-time generation and the
 * future `add:crud` command (PLAN.md §7f - one core implementation, two
 * entry points).
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context
 * @param {object} entityConfig - minimal+inferred entity config
 */
export async function writeCrudEntity(projectRoot, context, entityConfig) {
  const entity = resolveEntity(entityConfig);
  const entityContext = { ...context, entity };
  const feature = entity.name;

  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'validation.ts.ejs'),
    `src/${context.path('validation', { feature })}.ts`,
    entityContext
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'types.ts.ejs'),
    `src/${context.path('types', { feature })}.ts`,
    entityContext
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'service.ts.ejs'),
    `src/${context.path('service', { feature })}.ts`,
    entityContext
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'hook.ts.ejs'),
    `src/${context.path('hook', { feature, name: `use${entity.pascalName}` })}.ts`,
    entityContext
  );
  if (entity.listView !== 'card') {
    await writeRenderedFile(
      projectRoot,
      path.join(CRUD_TEMPLATES_DIR, 'columns.tsx.ejs'),
      `src/${context.path('columns', { feature })}.tsx`,
      entityContext
    );
  }

  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'mock.ts.ejs'),
    `src/${context.path('mock', { feature })}.ts`,
    entityContext
  );

  if (entity.searchableFields.length || entity.filterableFields.length) {
    await writeRenderedFile(
      projectRoot,
      path.join(CRUD_TEMPLATES_DIR, 'filters.tsx.ejs'),
      `src/${context.path('filters', { feature })}.tsx`,
      entityContext
    );
  }

  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'component/Form.tsx.ejs'),
    `src/${context.path('component', { feature, name: `${entity.pascalName}Form` })}.tsx`,
    entityContext
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'component/Dialog.tsx.ejs'),
    `src/${context.path('component', { feature, name: `${entity.pascalName}Dialog` })}.tsx`,
    entityContext
  );
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'component/RowActions.tsx.ejs'),
    `src/${context.path('component', { feature, name: `${entity.pascalName}RowActions` })}.tsx`,
    entityContext
  );
  if (entity.listView === 'card') {
    await writeRenderedFile(
      projectRoot,
      path.join(CRUD_TEMPLATES_DIR, 'component/CardGrid.tsx.ejs'),
      `src/${context.path('component', { feature, name: `${entity.pascalName}CardGrid` })}.tsx`,
      entityContext
    );
  }
  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'component/ListPage.tsx.ejs'),
    `src/${context.path('component', { feature, name: `${entity.pascalName}ListPage` })}.tsx`,
    entityContext
  );

  await writeRenderedFile(
    projectRoot,
    path.join(CRUD_TEMPLATES_DIR, 'store.ts.ejs'),
    `src/${context.path('store', { feature })}.ts`,
    entityContext
  );

  if (context.hasRouter) {
    await writeRenderedFile(
      projectRoot,
      path.join(CRUD_TEMPLATES_DIR, 'route/page.tsx.ejs'),
      `src/${context.routePath(entity.plural)}.tsx`,
      entityContext
    );
  }
}
