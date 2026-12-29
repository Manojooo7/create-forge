/**
 * fieldRules
 * Implements the 7 field-inference rules locked in PLAN.md §5.4. Pure
 * functions - no I/O, no template concerns - so entityResolver.js and every
 * CRUD template rely on one source of truth for field behavior instead of
 * re-deriving it from name/type patterns themselves.
 */

const DISPLAY_NAME_FIELDS = new Set(['name', 'title', 'label']);
const TEXTAREA_NAME_FIELDS = new Set(['description', 'notes', 'content']);
const READONLY_DATE_FIELDS = new Set(['createdAt', 'updatedAt']);
const AT_SUFFIX_RE = /At$/;

/** Human-readable label from a camelCase field name, e.g. 'isActive' -> 'Is Active'. */
export function toLabel(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

/**
 * Enrich one { name, type, values?, relatedEntity? } field with the
 * behavior implied by the 7 inference rules. Does NOT apply overrides -
 * see resolveFields() for the override merge.
 * @param {object} field
 * @returns {object} enriched field descriptor
 */
export function inferField(field) {
  const { name, type, values, relatedEntity } = field;
  const lowerName = name.toLowerCase();

  const inferred = {
    name,
    type,
    values,
    relatedEntity,
    label: toLabel(name),
    searchable: false,
    filterable: false,
    sortable: false,
    required: true,
    showInTable: true,
    showInCard: false,
    readOnly: false,
    excludeFromForm: false,
    isDisplayCandidate: false,
    rendering: 'text',
    zodExpr: 'z.string().min(1)',
    // The field's type on a fetched record. Kept separate from `zodExpr` so
    // a read-only resource gets a typed record without a write schema.
    tsType: 'string',
    optional: false,
    // Literal JS expression embedded directly into the generated form's
    // `defaultValues` - keeps every RHF field controlled from first render
    // regardless of create (no initialValues) vs edit (spread on top).
    defaultValueExpr: "''",
  };

  switch (type) {
    case 'number':
      inferred.rendering = 'number';
      inferred.zodExpr = 'z.coerce.number()';
      inferred.tsType = 'number';
      inferred.defaultValueExpr = '0';
      break;

    case 'boolean':
      // Rule 6: checkbox, tri-state filterable, never searchable. No
      // `.default()` here - it makes Zod's input/output types diverge,
      // which breaks zodResolver's generic inference in useForm<T>. The
      // default lives in the form's defaultValues instead (see below).
      inferred.rendering = 'checkbox';
      inferred.filterable = true;
      inferred.zodExpr = 'z.boolean()';
      inferred.tsType = 'boolean';
      inferred.defaultValueExpr = 'false';
      break;

    case 'date':
      // Rule 4: sortable + shown in table; createdAt/updatedAt are
      // read-only and excluded from create/edit forms.
      //
      // Typed (and validated) as a plain string, not `z.coerce.date()`/
      // `Date` - JSON has no Date type, so a real API response and a native
      // `<input type="date">` (Form.tsx.ejs) both hand back/expect a string
      // (`YYYY-MM-DD`) here; typing this `Date` made the two disagree with
      // each other and with react-hook-form's inferred field value type.
      inferred.rendering = 'date';
      inferred.sortable = true;
      inferred.zodExpr = 'z.string().min(1)';
      if (READONLY_DATE_FIELDS.has(name)) {
        inferred.readOnly = true;
        inferred.excludeFromForm = true;
        inferred.required = false;
        inferred.zodExpr = 'z.string().optional()';
      }
      break;

    case 'enum':
      // Rule 3: filterable select, shown in table.
      inferred.rendering = 'select';
      inferred.filterable = true;
      inferred.zodExpr = `z.enum([${(values || []).map((v) => `'${v}'`).join(', ')}])`;
      inferred.tsType = values?.length ? values.map((v) => `'${v}'`).join(' | ') : 'string';
      // '' isn't assignable to the resulting string-literal union - default
      // to the first declared value instead.
      inferred.defaultValueExpr = values?.length ? `'${values[0]}'` : "''";
      break;

    case 'relation':
      // Rule 5: async searchable select sourced from the related entity's
      // list endpoint; never searchable itself (the raw id isn't).
      inferred.rendering = 'async-select';
      inferred.searchable = false;
      inferred.zodExpr = 'z.string().min(1)';
      break;

    case 'string':
    default:
      applyStringRules(inferred, lowerName);
      break;
  }

  // Rule 3 (name-based): a field literally named "status" not authored as
  // type:'enum' still gets the filterable/select/table treatment.
  if (lowerName === 'status' && type !== 'enum') {
    inferred.filterable = true;
    inferred.rendering = 'select';
  }

  // Rule 4 (name-based): *At suffix on a non-date field still gets
  // sortable (type:'date' already handled above).
  if (type !== 'date' && AT_SUFFIX_RE.test(name)) {
    inferred.sortable = true;
  }

  return inferred;
}

function applyStringRules(inferred, lowerName) {
  if (DISPLAY_NAME_FIELDS.has(lowerName)) {
    // Rule 1: name/title/label - searchable, required, shown in table,
    // and the default displayField candidate.
    inferred.searchable = true;
    inferred.required = true;
    inferred.isDisplayCandidate = true;
    inferred.zodExpr = 'z.string().min(1)';
    return;
  }

  if (lowerName === 'email') {
    // Rule 2: searchable, zod .email().
    inferred.searchable = true;
    inferred.zodExpr = 'z.string().email()';
    return;
  }

  if (TEXTAREA_NAME_FIELDS.has(lowerName)) {
    // Rule 7: textarea, shown in card, excluded from table by default.
    inferred.rendering = 'textarea';
    inferred.showInCard = true;
    inferred.showInTable = false;
    inferred.required = false;
    inferred.optional = true;
    inferred.zodExpr = 'z.string().optional()';
    return;
  }

  inferred.zodExpr = 'z.string().min(1)';
}

/**
 * JS expression displaying a field's value (card grid, detail page).
 * @param {object} field - resolved field descriptor
 * @param {string} accessor - expression reading the raw value, e.g. 'row.price'
 */
export function displayExpr(field, accessor) {
  if (field.rendering === 'checkbox') return `${accessor} ? 'Yes' : 'No'`;
  if (field.rendering === 'date') return `new Date(${accessor}).toLocaleDateString()`;
  return accessor;
}

/**
 * Resolve every field's inferred behavior, then apply the entity's
 * `overrides` bag on top (overrides win over inference, per field name).
 * @param {object[]} fields
 * @param {object} [overrides] - { [fieldName]: partial field descriptor }
 * @returns {object[]} resolved field descriptors
 */
export function resolveFields(fields = [], overrides = {}) {
  return fields.map((field) => {
    const inferred = inferField(field);
    const override = overrides[field.name];
    return override ? { ...inferred, ...override } : inferred;
  });
}

/**
 * Resolve the entity's displayField (card title, relation display value):
 * explicit override wins, else the first rule-1 candidate, else the first
 * plain string field, else the entity's first field.
 * @param {object[]} resolvedFields
 * @param {string} [explicit]
 * @returns {string|undefined}
 */
export function resolveDisplayField(resolvedFields, explicit) {
  if (explicit) return explicit;
  const candidate = resolvedFields.find((f) => f.isDisplayCandidate);
  if (candidate) return candidate.name;
  const firstString = resolvedFields.find((f) => f.type === 'string');
  return firstString ? firstString.name : resolvedFields[0]?.name;
}
