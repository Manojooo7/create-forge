/**
 * mockData
 * Generates fallback rows for a CRUD entity's list page (PLAN.md §7f) - shown
 * while the real backend hasn't responded yet (or doesn't exist at all,
 * since create-forge only scaffolds the frontend), so the generated app
 * looks and behaves like a working demo out of the box instead of an empty
 * or errored screen. `entityResolver.js` attaches the result as
 * `entity.mockRows`; `mock.ts.ejs` renders it as a typed constant via plain
 * `JSON.stringify` - every field type here (including dates, see
 * fieldRules.js) is representable as a JSON literal, so no custom
 * serialization is needed.
 */

/**
 * @param {object[]} resolvedFields - entity.fields (fieldRules.resolveFields output)
 * @param {object[]} [explicitMockData] - curated partial rows (CRUD_PRESETS' `mockData`);
 *   used as-is when present, one output row per entry, backfilling any field
 *   a given row doesn't specify.
 * @param {number} [count] - rows to synthesize when there's no explicit data
 * @returns {object[]} plain row objects, each including `id`
 */
export function resolveMockRows(resolvedFields, explicitMockData, count = 6) {
  const source = explicitMockData?.length ? explicitMockData : Array.from({ length: count }, () => ({}));

  return source.map((partialRow, index) => {
    const row = { id: `mock-${index + 1}` };
    for (const field of resolvedFields) {
      row[field.name] = Object.prototype.hasOwnProperty.call(partialRow, field.name)
        ? partialRow[field.name]
        : sampleValue(field, index);
    }
    return row;
  });
}

/** One plausible value for `field`, varied by `index` so rows don't repeat. */
function sampleValue(field, index) {
  const n = index + 1;
  const lowerName = field.name.toLowerCase();

  if (field.type === 'number') {
    return /price|total|amount|cost/.test(lowerName) ? Number((9.99 + index * 5.5).toFixed(2)) : n * 10;
  }
  if (field.type === 'boolean') {
    return index % 2 === 0;
  }
  if (field.type === 'date') {
    // `validation.ts.ejs` types excludeFromForm date fields (createdAt/updatedAt)
    // as `string`, and z.coerce.date() form fields accept an ISO string too.
    return new Date(Date.now() - index * 86400000).toISOString();
  }
  if (field.type === 'relation') {
    return `${field.relatedEntity ?? 'related'}-${n}`;
  }
  if (field.type === 'enum' || (field.rendering === 'select' && field.values?.length)) {
    return field.values[index % field.values.length];
  }
  if (field.rendering === 'select') {
    // Name-based "status" rule (fieldRules.js) with no explicit enum values.
    return ['active', 'inactive'][index % 2];
  }
  if (lowerName === 'email') {
    return `user${n}@example.com`;
  }
  if (field.rendering === 'textarea') {
    return `Sample ${field.label.toLowerCase()} for item ${n}.`;
  }
  return `Sample ${field.label} ${n}`;
}
