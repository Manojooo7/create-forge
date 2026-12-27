/**
 * operations
 * The five standard resource operations and everything that follows from
 * which ones were picked (PLAN.md §7m). A resource is generated à la carte:
 * nothing here or downstream assumes all five are present.
 *
 * Adding an operation means adding an entry here plus a
 * `templates/crud/ops/<key>/` folder - the shared file shells never change.
 */
export const OPERATIONS = [
  { key: 'list', label: 'List', isWrite: false },
  { key: 'get', label: 'Get one (detail page)', isWrite: false },
  { key: 'create', label: 'Create', isWrite: true },
  { key: 'update', label: 'Update', isWrite: true },
  { key: 'delete', label: 'Delete', isWrite: true },
];

export const OP_KEYS = OPERATIONS.map((op) => op.key);

/**
 * Validate, de-duplicate and canonically order a list of operation keys.
 * @param {string[]} ops
 * @returns {string[]}
 */
export function normalizeOps(ops) {
  const unknown = ops.filter((op) => !OP_KEYS.includes(op));
  if (unknown.length) {
    throw new Error(`Unknown operation(s): ${unknown.join(', ')}. Choose from: ${OP_KEYS.join(', ')}.`);
  }
  if (!ops.length) {
    throw new Error(`Pick at least one operation: ${OP_KEYS.join(', ')}.`);
  }
  return OP_KEYS.filter((op) => ops.includes(op));
}

/** Parse the `--ops list,get` flag value. */
export function parseOps(value) {
  return normalizeOps(
    value
      .split(',')
      .map((op) => op.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Operations of an entity config. Entities recorded in a manifest before
 * operations were selectable have no `ops` and were generated with all five.
 */
export function entityOps(entityConfig) {
  return entityConfig.ops ? normalizeOps(entityConfig.ops) : OP_KEYS;
}

export const hasListPage = (entityConfig) => entityOps(entityConfig).includes('list');
export const hasDetailPage = (entityConfig) => entityOps(entityConfig).includes('get');
export const hasPage = (entityConfig) => hasListPage(entityConfig) || hasDetailPage(entityConfig);

/** Create and update share the form and its zod write schema. */
export const needsForm = (ops) => ops.includes('create') || ops.includes('update');

/** Only a table-view list page uses DataTable / @tanstack/react-table. */
export const needsDataTable = (entityConfig) =>
  hasListPage(entityConfig) && (entityConfig.listView ?? 'table') !== 'card';

/** Project addons the generated files import directly. */
export function requiredAddons(ops) {
  return ['tanstackQuery', 'apiClient', 'shadcn', ...(needsForm(ops) ? ['forms'] : [])];
}
