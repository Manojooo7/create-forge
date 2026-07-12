/**
 * PathResolver
 * Maps a logical type (+ feature/name) to a physical path relative to `src/`.
 * Generators must never hardcode paths - always ask this module.
 *
 * Structure mappings are kept in separate tables (MODULAR_MAP now,
 * ATOMIC_MAP added in Week 4) so adding atomic support is additive:
 * resolvePath() already dispatches on `structure`.
 */

// Fixed regardless of structure (locked decision: lib/utils.ts fixed location,
// base alias @/* -> src/* identical in both structures).
const FIXED_MAP = {
  'lib-utils': () => 'lib/utils',
  'query-client': () => 'lib/queryClient',
};

const MODULAR_MAP = {
  component: ({ feature, name }) => `features/${feature}/components/${name}`,
  hook: ({ feature, name }) => `features/${feature}/hooks/${name}`,
  service: ({ feature }) => `features/${feature}/services/${feature}.service`,
  types: ({ feature }) => `features/${feature}/types/${feature}.types`,
  validation: ({ feature }) => `features/${feature}/validation`,
  columns: ({ feature }) => `features/${feature}/columns`,
  filters: ({ feature }) => `features/${feature}/filters`,
  store: ({ feature }) => `store/${feature}Store`,
  'ui-component': ({ name }) => `components/ui/${name}`,
};

const ATOMIC_MAP = {
  // Populated in Week 4 once the modular pattern is proven.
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
    if (structure === 'atomic') {
      throw new Error(
        `resolvePath: atomic structure not yet implemented (logicalType "${logicalType}") - planned for Week 4`
      );
    }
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
