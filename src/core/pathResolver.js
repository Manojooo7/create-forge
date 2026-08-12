/**
 * PathResolver
 * Maps a logical type (+ feature/name) to a physical path relative to `src/`.
 * Generators must never hardcode paths - always ask this module.
 *
 * Structure mappings are kept in separate tables (MODULAR_MAP, ATOMIC_MAP)
 * so adding a structure is additive: resolvePath() just dispatches on
 * `structure` and callers never change.
 */

// Fixed regardless of structure (locked decision: lib/utils.ts fixed location,
// base alias @/* -> src/* identical in both structures). Root-level concerns
// (auth store, query client, api client layer) live in the same place no
// matter which folder structure is chosen - only per-feature CRUD output
// (MODULAR_MAP / ATOMIC_MAP below) actually varies by structure.
const FIXED_MAP = {
  'lib-utils': () => 'lib/utils',
  // Shared, reusable zod primitives (emailSchema, passwordSchema, ...) - not
  // to be confused with the per-feature `validation` logical type below,
  // which is per-feature CRUD output (Phase 2) and lives at a
  // structure-dependent path instead.
  'lib-validation': () => 'lib/validation',
  'query-client': () => 'lib/queryClient',
  'auth-store': () => 'store/authStore',
  axios: () => 'lib/axios',
  'api-client': () => 'lib/apiClient',
  case: () => 'lib/case',
  // CRUD generator (Phase 2, PLAN.md §7f): sorting/pagination wrapper over
  // shadcn's table.tsx, written once per project regardless of how many
  // CRUD entities use it - never per-entity like `columns`/`filters`.
  'data-table': () => 'components/DataTable',
  // Shared shadcn "Data Table" reusable pieces (sortable/hideable column
  // header, pagination bar, column-visibility toggle) - written alongside
  // `data-table`, once per project, same reasoning.
  'data-table-column-header': () => 'components/data-table-column-header',
  'data-table-pagination': () => 'components/data-table-pagination',
  'data-table-view-options': () => 'components/data-table-view-options',
};

const MODULAR_MAP = {
  component: ({ feature, name }) => `features/${feature}/components/${name}`,
  hook: ({ feature, name }) => `features/${feature}/hooks/${name}`,
  service: ({ feature }) => `features/${feature}/services/${feature}.service`,
  types: ({ feature }) => `features/${feature}/types/${feature}.types`,
  validation: ({ feature }) => `features/${feature}/validation`,
  columns: ({ feature }) => `features/${feature}/columns`,
  filters: ({ feature }) => `features/${feature}/filters`,
  mock: ({ feature }) => `features/${feature}/mock`,
  store: ({ feature }) => `store/${feature}Store`,
  'ui-component': ({ name }) => `components/ui/${name}`,
};

// Atomic ("design-system") groups by type first, feature second - the
// opposite of Modular's feature-first `features/<feature>/<type>/...`.
// 'ui-component' deliberately stays at `components/ui/<name>` in both maps:
// it's the shadcn CLI's own convention (see componentsJson.js aliases.ui),
// and every shadcn template already resolves cross-imports dynamically via
// importPath('ui-component', ...) rather than hardcoding the path, so this
// costs nothing to keep consistent across structures.
const ATOMIC_MAP = {
  component: ({ feature, name }) => `components/${feature}/${name}`,
  hook: ({ feature, name }) => `hooks/${feature}/${name}`,
  service: ({ feature }) => `services/${feature}.service`,
  types: ({ feature }) => `types/${feature}.types`,
  validation: ({ feature }) => `validation/${feature}`,
  columns: ({ feature }) => `columns/${feature}`,
  filters: ({ feature }) => `filters/${feature}`,
  mock: ({ feature }) => `mock/${feature}`,
  store: ({ feature }) => `store/${feature}Store`,
  'ui-component': ({ name }) => `components/ui/${name}`,
};

const STRUCTURE_MAPS = {
  modular: MODULAR_MAP,
  atomic: ATOMIC_MAP,
};

/**
 * Resolve a logical type to a path relative to `src/` (no extension).
 * @param {object} opts
 * @param {'modular'|'atomic'} opts.structure
 * @param {string} opts.logicalType - e.g. 'component', 'hook', 'lib-utils'
 * @param {string} [opts.feature] - feature/module name (e.g. 'order')
 * @param {string} [opts.name] - specific file name (e.g. 'OrderForm', 'button')
 * @returns {string} path relative to src/, e.g. 'features/order/components/OrderForm'
 */
export function resolvePath({ structure, logicalType, feature, name } = {}) {
  if (!structure) {
    throw new Error('resolvePath: structure is required');
  }
  if (!logicalType) {
    throw new Error('resolvePath: logicalType is required');
  }

  if (FIXED_MAP[logicalType]) {
    return FIXED_MAP[logicalType]({ feature, name });
  }

  const map = STRUCTURE_MAPS[structure];
  if (!map) {
    throw new Error(`resolvePath: unknown structure "${structure}"`);
  }

  const resolver = map[logicalType];
  if (!resolver) {
    throw new Error(
      `resolvePath: unknown logicalType "${logicalType}" for structure "${structure}"`
    );
  }

  return resolver({ feature, name });
}

/**
 * Base import alias, identical across structures.
 * @returns {string}
 */
export function getBaseAlias() {
  return '@/*';
}

/**
 * Convenience: resolve + prefix with the @/ import alias, e.g. '@/lib/utils'.
 * @param {object} opts - same shape as resolvePath()
 * @returns {string}
 */
export function resolveImport(opts) {
  return `@/${resolvePath(opts)}`;
}

/**
 * List logical types supported for a given structure (FIXED_MAP always included).
 * @param {'modular'|'atomic'} structure
 * @returns {string[]}
 */
export function getSupportedLogicalTypes(structure) {
  const map = STRUCTURE_MAPS[structure];
  if (!map) {
    throw new Error(`getSupportedLogicalTypes: unknown structure "${structure}"`);
  }
  return [...Object.keys(FIXED_MAP), ...Object.keys(map)];
}
