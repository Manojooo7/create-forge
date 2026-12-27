// Test: entityResolver - endpoint resolution + displayField + naming (PLAN.md §7f)
import assert from 'node:assert/strict';
import { resolveEntity, toPascalCase, toCamelCase } from '../src/core/entityResolver.js';

assert(toPascalCase('product') === 'Product', 'toPascalCase on a plain lowercase word');
assert(toPascalCase('blogPost') === 'BlogPost', 'toPascalCase preserves internal camel humps');
assert(toCamelCase('Product') === 'product', 'toCamelCase lowercases the first letter');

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

assert(resolved.pascalName === 'Product', 'pascalName derived from entity.name');
assert(resolved.camelName === 'product', 'camelName derived from entity.name');
assert(resolved.displayField === 'name', 'displayField resolves to the rule-1 candidate');
assert(resolved.pagination === 'offset', 'pagination defaults/passes through');

// Default REST endpoints, inferred from `plural`
assert(resolved.endpoints.list === '/products', 'default list endpoint from plural');
assert(resolved.endpoints.get === '/products/:id', 'default get endpoint');
assert(resolved.endpoints.create === '/products', 'default create endpoint');
assert(resolved.endpoints.update === '/products/:id', 'default update endpoint');
assert(resolved.endpoints.remove === '/products/:id', 'default remove endpoint');

// basePath override replaces the inferred base entirely
const overridden = resolveEntity({ ...productEntity, basePath: '/api/v2/inventory-items' });
assert(overridden.endpoints.list === '/api/v2/inventory-items', 'basePath overrides the list endpoint');
assert(
  overridden.endpoints.get === '/api/v2/inventory-items/:id',
  'basePath override still gets :id-suffixed for get/update/remove'
);

// Derived field buckets
assert(
  resolved.formFields.some((f) => f.name === 'createdAt') === false,
  'createdAt excluded from formFields (read-only, server-owned)'
);
assert(resolved.tableFields.some((f) => f.name === 'description') === false, 'description excluded from tableFields by default');
assert(resolved.cardFields.some((f) => f.name === 'description') === true, 'description included in cardFields');
assert(resolved.searchableFields.length === 1 && resolved.searchableFields[0].name === 'name', 'searchableFields');
assert(
  resolved.filterableFields.map((f) => f.name).sort().join(',') === 'isActive,status',
  'filterableFields includes status (enum) and isActive (boolean)'
);

// Explicit entity-level displayField override
const withOverride = resolveEntity({ ...productEntity, displayField: 'price' });
assert(withOverride.displayField === 'price', 'entity-level displayField override wins over inference');

// Validation guards
try {
  resolveEntity({ plural: 'products', fields: [] });
  assert(false, 'missing name should throw');
} catch (e) {
  assert(/name is required/.test(e.message), 'threw for missing entity.name');
}
try {
  resolveEntity({ name: 'product', plural: 'products', pagination: 'nope', fields: [] });
  assert(false, 'unknown pagination should throw');
} catch (e) {
  assert(/unknown pagination/.test(e.message), 'threw for unknown pagination');
}

console.log('✓ entityResolver tests passed');
