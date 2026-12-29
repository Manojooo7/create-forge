// Test: fieldRules - the 7 field-inference rules (PLAN.md §5.4)
import assert from 'node:assert/strict';
import { inferField, resolveFields, resolveDisplayField, toLabel } from '../src/core/fieldRules.js';

// toLabel
assert(toLabel('isActive') === 'Is Active', 'toLabel humanizes camelCase');
assert(toLabel('name') === 'Name', 'toLabel capitalizes single words');

// Rule 1: name/title/label -> searchable, required, showInTable, displayField candidate
{
  const f = inferField({ name: 'name', type: 'string' });
  assert(f.searchable === true, 'rule 1: name is searchable');
  assert(f.required === true, 'rule 1: name is required');
  assert(f.showInTable === true, 'rule 1: name shown in table');
  assert(f.isDisplayCandidate === true, 'rule 1: name is a displayField candidate');
  assert(f.zodExpr === 'z.string().min(1)', 'rule 1: name zod expr');
}
{
  const f = inferField({ name: 'title', type: 'string' });
  assert(f.isDisplayCandidate === true, 'rule 1: title is also a displayField candidate');
}

// Rule 2: email -> searchable, zod .email()
{
  const f = inferField({ name: 'email', type: 'string' });
  assert(f.searchable === true, 'rule 2: email is searchable');
  assert(f.zodExpr === 'z.string().email()', 'rule 2: email zod expr');
  assert(f.isDisplayCandidate === false, 'rule 2: email is not a displayField candidate');
}

// Rule 3: status name or type:'enum' -> filterable, select, showInTable
{
  const f = inferField({ name: 'status', type: 'enum', values: ['draft', 'published'] });
  assert(f.filterable === true, 'rule 3: status/enum is filterable');
  assert(f.rendering === 'select', 'rule 3: status/enum renders as select');
  assert(f.showInTable === true, 'rule 3: status/enum shown in table');
  assert(f.zodExpr === "z.enum(['draft', 'published'])", 'rule 3: enum zod expr');
  assert(f.defaultValueExpr === "'draft'", 'rule 3: enum defaultValueExpr uses the first declared value');
}
{
  const f = inferField({ name: 'status', type: 'string' });
  assert(f.filterable === true, 'rule 3: field literally named status is filterable even if type is string');
  assert(f.rendering === 'select', 'rule 3: field literally named status renders as select');
}

// Rule 4: *At suffix or type:'date' -> sortable, showInTable; createdAt/updatedAt read-only + excluded
{
  const f = inferField({ name: 'publishedAt', type: 'date' });
  assert(f.sortable === true, 'rule 4: date field is sortable');
  assert(f.showInTable === true, 'rule 4: date field shown in table');
  assert(f.readOnly === false, 'rule 4: publishedAt is not read-only');
  assert(f.excludeFromForm === false, 'rule 4: publishedAt is not excluded from form');
}
{
  const f = inferField({ name: 'createdAt', type: 'date' });
  assert(f.readOnly === true, 'rule 4: createdAt is read-only');
  assert(f.excludeFromForm === true, 'rule 4: createdAt excluded from create/edit forms');
  assert(f.required === false, 'rule 4: createdAt not required (server-owned)');
}
{
  const f = inferField({ name: 'updatedAt', type: 'date' });
  assert(f.readOnly === true, 'rule 4: updatedAt is read-only');
}
{
  // *At suffix without type:'date' still gets sortable, per the name-based rule.
  const f = inferField({ name: 'expiresAt', type: 'string' });
  assert(f.sortable === true, 'rule 4: *At suffix on non-date type is still sortable');
}

// Rule 5: type:'relation' -> async-select, never searchable, shown in table
{
  const f = inferField({ name: 'supplierId', type: 'relation', relatedEntity: 'supplier' });
  assert(f.rendering === 'async-select', 'rule 5: relation renders as async-select');
  assert(f.searchable === false, 'rule 5: relation is never searchable');
  assert(f.showInTable === true, 'rule 5: relation shown in table');
  assert(f.relatedEntity === 'supplier', 'rule 5: relatedEntity passed through');
}

// Rule 6: type:'boolean' -> checkbox, filterable (tri-state), never searchable
{
  const f = inferField({ name: 'isActive', type: 'boolean' });
  assert(f.rendering === 'checkbox', 'rule 6: boolean renders as checkbox');
  assert(f.filterable === true, 'rule 6: boolean is filterable');
  assert(f.searchable === false, 'rule 6: boolean is never searchable');
  assert(f.zodExpr === 'z.boolean()', 'rule 6: boolean zod expr (no .default(), see fieldRules.js comment)');
  assert(f.defaultValueExpr === 'false', 'rule 6: boolean defaultValueExpr for the form');
}

// Rule 7: description/notes/content -> textarea, showInCard, excluded from table by default
for (const name of ['description', 'notes', 'content']) {
  const f = inferField({ name, type: 'string' });
  assert(f.rendering === 'textarea', `rule 7: ${name} renders as textarea`);
  assert(f.showInCard === true, `rule 7: ${name} shown in card`);
  assert(f.showInTable === false, `rule 7: ${name} excluded from table by default`);
}

// Default string field (no matching name rule)
{
  const f = inferField({ name: 'sku', type: 'string' });
  assert(f.rendering === 'text', 'default string renders as text');
  assert(f.showInTable === true, 'default string shown in table');
  assert(f.searchable === false, 'default string is not searchable');
}

// Number field
{
  const f = inferField({ name: 'price', type: 'number' });
  assert(f.rendering === 'number', 'number field renders as number input');
  assert(f.zodExpr === 'z.coerce.number()', 'number field zod expr uses coerce');
}

// resolveFields: overrides win over inference
{
  const fields = resolveFields([{ name: 'description', type: 'string' }], {
    description: { showInTable: true },
  });
  assert(fields[0].showInTable === true, 'override wins over inferred showInTable');
  assert(fields[0].showInCard === true, 'non-overridden inferred properties survive the merge');
}

// resolveDisplayField: explicit > rule-1 candidate > first string > first field
{
  const fields = resolveFields([
    { name: 'sku', type: 'string' },
    { name: 'title', type: 'string' },
  ]);
  assert(resolveDisplayField(fields) === 'title', 'displayField falls back to the rule-1 candidate');
  assert(
    resolveDisplayField(fields, 'sku') === 'sku',
    'explicit displayField override wins over inference'
  );
}
{
  const fields = resolveFields([{ name: 'price', type: 'number' }]);
  assert(
    resolveDisplayField(fields) === 'price',
    'displayField falls back to the first field when no string field exists'
  );
}

console.log('✓ fieldRules tests passed');
