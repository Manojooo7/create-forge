// Test: PathResolver
import { resolvePath, resolveImport, getSupportedLogicalTypes } from '../src/core/pathResolver.js';

// Fixed paths - identical regardless of structure
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'lib-utils' }) === 'lib/utils',
  'lib-utils should resolve to lib/utils (modular)'
);
console.assert(
  resolvePath({ structure: 'atomic', logicalType: 'lib-utils' }) === 'lib/utils',
  'lib-utils should resolve to lib/utils (atomic) even though atomic mapping is empty'
);

// Modular mapping
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'component', feature: 'order', name: 'OrderForm' }) ===
    'features/order/components/OrderForm',
  'component should resolve under features/<feature>/components'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'hook', feature: 'order', name: 'useOrders' }) ===
    'features/order/hooks/useOrders',
  'hook should resolve under features/<feature>/hooks'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'service', feature: 'order' }) ===
    'features/order/services/order.service',
  'service should resolve to features/<feature>/services/<feature>.service'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'store', feature: 'order' }) === 'store/orderStore',
  'store should resolve to store/<feature>Store'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'ui-component', name: 'button' }) ===
    'components/ui/button',
  'ui-component should resolve under components/ui'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'types', feature: 'order' }) ===
    'features/order/types/order.types',
  'types should resolve to features/<feature>/types/<feature>.types'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'validation', feature: 'order' }) ===
    'features/order/validation',
  'validation should resolve to features/<feature>/validation'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'columns', feature: 'order' }) ===
    'features/order/columns',
  'columns should resolve to features/<feature>/columns'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'filters', feature: 'order' }) ===
    'features/order/filters',
  'filters should resolve to features/<feature>/filters'
);
console.assert(
  resolvePath({ structure: 'modular', logicalType: 'query-client' }) === 'lib/queryClient',
  'query-client is fixed regardless of structure'
);

// resolveImport prefixes with @/
console.assert(
  resolveImport({ structure: 'modular', logicalType: 'lib-utils' }) === '@/lib/utils',
  'resolveImport should prefix with @/'
);

// Unknown logical type / structure should throw
try {
  resolvePath({ structure: 'modular', logicalType: 'nope' });
  console.assert(false, 'unknown logicalType should throw');
} catch (e) {
  console.assert(e instanceof Error, 'threw an Error for unknown logicalType');
}

try {
  resolvePath({ structure: 'atomic', logicalType: 'component', feature: 'order', name: 'OrderForm' });
  console.assert(false, 'atomic component should throw (not yet implemented)');
} catch (e) {
  console.assert(/not yet implemented/.test(e.message), 'atomic throws a clear "not yet implemented" message');
}

console.assert(
  getSupportedLogicalTypes('modular').includes('component'),
  'getSupportedLogicalTypes(modular) includes component'
);

console.log('✓ PathResolver tests passed');
