// Test: PathResolver
import assert from 'node:assert/strict';
import { resolvePath, resolveImport, getSupportedLogicalTypes } from '../src/core/pathResolver.js';

// Fixed paths - identical regardless of structure
assert(
  resolvePath({ structure: 'modular', logicalType: 'lib-utils' }) === 'lib/utils',
  'lib-utils should resolve to lib/utils (modular)'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'lib-utils' }) === 'lib/utils',
  'lib-utils should resolve to lib/utils (atomic too - fixed regardless of structure)'
);

// Modular mapping
assert(
  resolvePath({ structure: 'modular', logicalType: 'component', feature: 'order', name: 'OrderForm' }) ===
    'features/order/components/OrderForm',
  'component should resolve under features/<feature>/components'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'hook', feature: 'order', name: 'useOrders' }) ===
    'features/order/hooks/useOrders',
  'hook should resolve under features/<feature>/hooks'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'service', feature: 'order' }) ===
    'features/order/services/order.service',
  'service should resolve to features/<feature>/services/<feature>.service'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'store', feature: 'order' }) === 'store/orderStore',
  'store should resolve to store/<feature>Store'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'ui-component', name: 'button' }) ===
    'components/ui/button',
  'ui-component should resolve under components/ui'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'types', feature: 'order' }) ===
    'features/order/types/order.types',
  'types should resolve to features/<feature>/types/<feature>.types'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'validation', feature: 'order' }) ===
    'features/order/validation',
  'validation should resolve to features/<feature>/validation'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'columns', feature: 'order' }) ===
    'features/order/columns',
  'columns should resolve to features/<feature>/columns'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'filters', feature: 'order' }) ===
    'features/order/filters',
  'filters should resolve to features/<feature>/filters'
);
assert(
  resolvePath({ structure: 'modular', logicalType: 'query-client' }) === 'lib/queryClient',
  'query-client is fixed regardless of structure'
);

// resolveImport prefixes with @/
assert(
  resolveImport({ structure: 'modular', logicalType: 'lib-utils' }) === '@/lib/utils',
  'resolveImport should prefix with @/'
);

// Unknown logical type / structure should throw
try {
  resolvePath({ structure: 'modular', logicalType: 'nope' });
  assert(false, 'unknown logicalType should throw');
} catch (e) {
  assert(e instanceof Error, 'threw an Error for unknown logicalType');
}

// Atomic mapping (Week 4): type-first grouping, opposite of Modular's feature-first.
assert(
  resolvePath({ structure: 'atomic', logicalType: 'component', feature: 'order', name: 'OrderForm' }) ===
    'components/order/OrderForm',
  'atomic component should resolve under components/<feature>'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'hook', feature: 'order', name: 'useOrders' }) ===
    'hooks/order/useOrders',
  'atomic hook should resolve under hooks/<feature>'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'service', feature: 'order' }) === 'services/order.service',
  'atomic service should resolve to services/<feature>.service'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'store', feature: 'order' }) === 'store/orderStore',
  'atomic store should resolve to store/<feature>Store (same as modular)'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'ui-component', name: 'button' }) === 'components/ui/button',
  'atomic ui-component stays under components/ui (shadcn CLI convention, same as modular)'
);

// New FIXED_MAP entries (Week 4): root-level concerns, identical regardless of structure.
assert(
  resolvePath({ structure: 'modular', logicalType: 'auth-store' }) === 'store/authStore',
  'auth-store is fixed regardless of structure'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'axios' }) === 'lib/axios',
  'axios is fixed regardless of structure'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'api-client' }) === 'lib/apiClient',
  'api-client is fixed regardless of structure'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'case' }) === 'lib/case',
  'case is fixed regardless of structure'
);

// shadcn "Data Table" reusable pieces (Phase 2): fixed, written once per
// project alongside `data-table`, same as the other FIXED_MAP entries above.
assert(
  resolvePath({ structure: 'modular', logicalType: 'data-table-column-header' }) ===
    'components/data-table-column-header',
  'data-table-column-header is fixed regardless of structure'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'data-table-pagination' }) === 'components/data-table-pagination',
  'data-table-pagination is fixed regardless of structure'
);
assert(
  resolvePath({ structure: 'atomic', logicalType: 'data-table-view-options' }) ===
    'components/data-table-view-options',
  'data-table-view-options is fixed regardless of structure'
);

assert(
  getSupportedLogicalTypes('modular').includes('component'),
  'getSupportedLogicalTypes(modular) includes component'
);
assert(
  getSupportedLogicalTypes('atomic').includes('component'),
  'getSupportedLogicalTypes(atomic) includes component'
);

console.log('✓ PathResolver tests passed');
