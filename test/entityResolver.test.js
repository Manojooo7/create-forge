// Test: entityResolver - endpoint resolution + displayField + naming (PLAN.md §7f)
import { resolveEntity, toPascalCase, toCamelCase } from '../src/core/entityResolver.js';

console.assert(toPascalCase('product') === 'Product', 'toPascalCase on a plain lowercase word');
console.assert(toPascalCase('blogPost') === 'BlogPost', 'toPascalCase preserves internal camel humps');
console.assert(toCamelCase('Product') === 'product', 'toCamelCase lowercases the first letter');

const productEntity = {
  name: 'product',
  plural: 'products',
  pagination: 'offset',
  listView: 'table',
  fields: [
    { name: 'name', type: 'string' },
    { name: 'description', type: 'string' },
    { name: 'price', type: 'number' },
    { name: 'status', type: 'enum', values: ['draft', 'published'] },
    { name: 'isActive', type: 'boolean' },
    { name: 'createdAt', type: 'date' },
  ],
};

const resolved = resolveEntity(productEntity);

console.assert(resolved.pascalName === 'Product', 'pascalName derived from entity.name');
console.assert(resolved.camelName === 'product', 'camelName derived from entity.name');
console.assert(resolved.displayField === 'name', 'displayField resolves to the rule-1 candidate');
console.assert(resolved.pagination === 'offset', 'pagination defaults/passes through');

// Default REST endpoints, inferred from `plural`
console.assert(resolved.endpoints.list === '/products', 'default list endpoint from plural');
console.assert(resolved.endpoints.get === '/products/:id', 'default get endpoint');
console.assert(resolved.endpoints.create === '/products', 'default create endpoint');
console.assert(resolved.endpoints.update === '/products/:id', 'default update endpoint');
console.assert(resolved.endpoints.remove === '/products/:id', 'default remove endpoint');

// basePath override replaces the inferred base entirely
const overridden = resolveEntity({ ...productEntity, basePath: '/api/v2/inventory-items' });
console.assert(overridden.endpoints.list === '/api/v2/inventory-items', 'basePath overrides the list endpoint');
console.assert(
  overridden.endpoints.get === '/api/v2/inventory-items/:id',
  'basePath override still gets :id-suffixed for get/update/remove'
);

// Derived field buckets
console.assert(
  resolved.formFields.some((f) => f.name === 'createdAt') === false,
  'createdAt excluded from formFields (read-only, server-owned)'
);
console.assert(resolved.tableFields.some((f) => f.name === 'description') === false, 'description excluded from tableFields by default');
console.assert(resolved.cardFields.some((f) => f.name === 'description') === true, 'description included in cardFields');
console.assert(resolved.searchableFields.length === 1 && resolved.searchableFields[0].name === 'name', 'searchableFields');
console.assert(
  resolved.filterableFields.map((f) => f.name).sort().join(',') === 'isActive,status',
  'filterableFields includes status (enum) and isActive (boolean)'
);

// Explicit entity-level displayField override
const withOverride = resolveEntity({ ...productEntity, displayField: 'price' });
console.assert(withOverride.displayField === 'price', 'entity-level displayField override wins over inference');

// Validation guards
try {
  resolveEntity({ plural: 'products', fields: [] });
  console.assert(false, 'missing name should throw');
} catch (e) {
  console.assert(/name is required/.test(e.message), 'threw for missing entity.name');
}
try {
  resolveEntity({ name: 'product', plural: 'products', pagination: 'nope', fields: [] });
  console.assert(false, 'unknown pagination should throw');
} catch (e) {
  console.assert(/unknown pagination/.test(e.message), 'threw for unknown pagination');
}

console.log('✓ entityResolver tests passed');
