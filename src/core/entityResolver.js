/**
 * entityResolver
 * Combines field inference (fieldRules.js) with entity-level concerns
 * (displayField, REST endpoint resolution, naming) into one fully-resolved
 * object ready for direct EJS consumption - no inference logic lives inside
 * the CRUD templates themselves (PLAN.md §7f).
 */
import { resolveFields, resolveDisplayField, toLabel } from './fieldRules.js';
import { resolveMockRows } from './mockData.js';
import { entityOps } from './operations.js';

/**
 * @param {object} entityConfig - minimal+inferred entity config (name, plural,
 *   fields, optional ops/pagination/listView/basePath/displayField/overrides)
 * @returns {object} fully-resolved entity, ready for CRUD templates
 */
export function resolveEntity(entityConfig) {
  const {
    name,
    plural,
    pagination = 'offset',
    listView = 'table',
    basePath,
    fields = [],
    overrides = {},
    displayField: explicitDisplayField,
    mockData: explicitMockData,
  } = entityConfig;

  if (!name) {
    throw new Error('resolveEntity: entity.name is required');
  }
  if (!plural) {
    throw new Error('resolveEntity: entity.plural is required');
  }
  if (pagination !== 'offset' && pagination !== 'cursor') {
    throw new Error(`resolveEntity: unknown pagination "${pagination}"`);
  }

  const resolvedFields = resolveFields(fields, overrides);
  const displayField = resolveDisplayField(resolvedFields, explicitDisplayField);
  const ops = entityOps(entityConfig);
  const searchableFields = resolvedFields.filter((f) => f.searchable);
  const filterableFields = resolvedFields.filter((f) => f.filterable);

  return {
    name,
    plural,
    ops,
    // Per-record menu (View/Edit/Delete): exists as soon as one operation has
    // something to put in it. "View" alone only makes sense from a list.
    hasRowActions:
      ops.includes('update') || ops.includes('delete') || (ops.includes('list') && ops.includes('get')),
    hasFilters: searchableFields.length > 0 || filterableFields.length > 0,
    pagination,
    listView,
    displayField,
    label: toLabel(name),
    pluralLabel: toLabel(plural),
    pascalName: toPascalCase(name),
    camelName: toCamelCase(name),
    fields: resolvedFields,
    formFields: resolvedFields.filter((f) => !f.excludeFromForm),
    tableFields: resolvedFields.filter((f) => f.showInTable),
    cardFields: resolvedFields.filter((f) => f.showInCard),
    searchableFields,
    filterableFields,
    endpoints: resolveEndpoints({ plural, basePath }),
    mockRows: resolveMockRows(resolvedFields, explicitMockData),
  };
}

/**
 * Default REST paths inferred from `plural`, overridable via `basePath`
 * (PLAN.md §7f "Endpoint resolution"). `basePath` replaces the inferred
 * base entirely rather than being appended to it.
 */
function resolveEndpoints({ plural, basePath }) {
  const base = basePath ?? `/${plural}`;
  return {
    list: base,
    get: `${base}/:id`,
    create: base,
    update: `${base}/:id`,
    remove: `${base}/:id`,
  };
}

export function toPascalCase(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/[-_]([a-z0-9])/g, (_m, ch) => ch.toUpperCase());
}

export function toCamelCase(str) {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}
