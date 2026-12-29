/**
 * crudPrompts
 * CRUD entity/field authoring prompts (PLAN.md §7f/§7i/§7j) - shared by both
 * entry points ("one core implementation, two entry points", §7f): the
 * scaffold-time cascade in src/prompt.js, and the post-scaffold `resource`
 * `resource` command (src/core/addCrud.js).
 *
 * One-at-a-time loop, not a single structured input: @inquirer/prompts has
 * no reasonable "structured blob" widget for nested entity/field data, and a
 * raw JSON input() would be error-prone and out of step with every other
 * prompt in this file. Only the minimal+inferred fields are asked (entity
 * name/plural/pagination/listView, field name/type/values/relatedEntity) -
 * everything else (overrides, basePath, displayField) stays inference-driven
 * and programmatic-only for now, per "smart defaults over configuration
 * explosion" (PLAN.md §5.4).
 *
 * CRUD_PRESETS (Task/Customer/Product/Order) short-circuit the field loop
 * with sensible defaults for common entities; "Custom entity..." falls
 * through to the original manual name+field authoring flow.
 */
import { checkbox, confirm, input, select } from '@inquirer/prompts';

import { OPERATIONS, needsForm } from './operations.js';

export const NAME_PATTERN = /^[a-z][a-zA-Z0-9]*$/;

const CUSTOM_ENTITY_CHOICE = '__custom__';

// Common entities users reach for first, with sensible fields pre-filled -
// picking one skips the field-by-field authoring loop entirely. "Custom
// entity..." always falls through to the original manual flow below.
export const CRUD_PRESETS = [
    {
        key: 'task',
        label: 'Task',
        plural: 'tasks',
        fields: [
            { name: 'title', type: 'string' },
            { name: 'description', type: 'string' },
            { name: 'status', type: 'enum', values: ['todo', 'inProgress', 'done'] },
            { name: 'priority', type: 'enum', values: ['low', 'medium', 'high'] },
            { name: 'dueDate', type: 'date' },
        ],
        // Shown on the list page (with a warning banner) until the real
        // endpoint responds - see src/core/mockData.js.
        mockData: [
            { title: 'Design homepage mockup', description: 'Explore three directions for the hero section.', status: 'inProgress', priority: 'high', dueDate: '2026-08-15' },
            { title: 'Fix login redirect bug', description: 'Users land on 404 after SSO callback.', status: 'todo', priority: 'high', dueDate: '2026-08-12' },
            { title: 'Write onboarding email copy', description: 'Draft the 3-part welcome sequence.', status: 'todo', priority: 'medium', dueDate: '2026-08-20' },
            { title: 'Update dependency versions', description: 'Bump React and Vite to latest minor.', status: 'done', priority: 'low', dueDate: '2026-08-01' },
            { title: 'Review Q3 roadmap doc', description: 'Leave comments before Friday planning.', status: 'inProgress', priority: 'medium', dueDate: '2026-08-14' },
        ],
    },
    {
        key: 'customer',
        label: 'Customer',
        plural: 'customers',
        fields: [
            { name: 'name', type: 'string' },
            { name: 'email', type: 'string' },
            { name: 'phone', type: 'string' },
            { name: 'company', type: 'string' },
            { name: 'status', type: 'enum', values: ['active', 'inactive'] },
        ],
        mockData: [
            { name: 'Ava Thompson', email: 'ava.thompson@example.com', phone: '+1 (555) 201-3344', company: 'Northwind Traders', status: 'active' },
            { name: 'Liam Carter', email: 'liam.carter@example.com', phone: '+1 (555) 484-2210', company: 'Initech', status: 'active' },
            { name: 'Sofia Martinez', email: 'sofia.martinez@example.com', phone: '+1 (555) 730-9981', company: 'Globex Corp', status: 'inactive' },
            { name: 'Noah Williams', email: 'noah.williams@example.com', phone: '+1 (555) 662-1150', company: 'Umbrella LLC', status: 'active' },
            { name: 'Emma Davis', email: 'emma.davis@example.com', phone: '+1 (555) 398-7765', company: 'Soylent Inc', status: 'inactive' },
        ],
    },
    {
        key: 'product',
        label: 'Product',
        plural: 'products',
        fields: [
            { name: 'name', type: 'string' },
            { name: 'sku', type: 'string' },
            { name: 'price', type: 'number' },
            { name: 'stock', type: 'number' },
            { name: 'category', type: 'string' },
        ],
        mockData: [
            { name: 'Wireless Mouse', sku: 'WM-1001', price: 24.99, stock: 152, category: 'Accessories' },
            { name: 'Mechanical Keyboard', sku: 'MK-2002', price: 89.5, stock: 47, category: 'Accessories' },
            { name: '27" 4K Monitor', sku: 'MN-3003', price: 349.0, stock: 12, category: 'Displays' },
            { name: 'USB-C Hub', sku: 'HB-4004', price: 39.99, stock: 88, category: 'Accessories' },
            { name: 'Standing Desk', sku: 'SD-5005', price: 429.0, stock: 5, category: 'Furniture' },
        ],
    },
    {
        key: 'order',
        label: 'Order',
        plural: 'orders',
        fields: [
            { name: 'orderNumber', type: 'string' },
            { name: 'customer', type: 'relation', relatedEntity: 'customer' },
            { name: 'total', type: 'number' },
            { name: 'status', type: 'enum', values: ['pending', 'shipped', 'delivered', 'cancelled'] },
            { name: 'orderDate', type: 'date' },
        ],
        mockData: [
            { orderNumber: 'ORD-10021', customer: 'customer-1', total: 129.98, status: 'delivered', orderDate: '2026-07-28' },
            { orderNumber: 'ORD-10022', customer: 'customer-2', total: 89.5, status: 'shipped', orderDate: '2026-08-02' },
            { orderNumber: 'ORD-10023', customer: 'customer-3', total: 349.0, status: 'pending', orderDate: '2026-08-06' },
            { orderNumber: 'ORD-10024', customer: 'customer-4', total: 39.99, status: 'cancelled', orderDate: '2026-07-30' },
            { orderNumber: 'ORD-10025', customer: 'customer-5', total: 468.99, status: 'pending', orderDate: '2026-08-07' },
        ],
    },
];

export function findCrudPreset(key) {
    return CRUD_PRESETS.find((preset) => preset.key === key.trim().toLowerCase());
}

export function validateIdentifier(label, value, usedNames) {
    const trimmed = value.trim();
    if (!trimmed) return `${label} is required`;
    if (!NAME_PATTERN.test(trimmed)) return `${label} must be camelCase, starting with a lowercase letter`;
    if (usedNames?.has(trimmed)) return `"${trimmed}" is already used`;
    return true;
}

/**
 * Best-guess singular of a resource name ('reports' -> 'report'). Only ever a
 * prompt default, so irregular plurals just mean typing the right one.
 * Returns the name unchanged when it doesn't look plural.
 */
export function singularize(name) {
    if (/(ss|us|is)$/.test(name) || !/[^s]s$/.test(name)) return name;
    if (/[^aeiou]ies$/.test(name)) return name.replace(/ies$/, 'y');
    if (/(ss|sh|ch|x|[^aeo]us)es$/.test(name)) return name.slice(0, -2);
    return name.slice(0, -1);
}

/**
 * Which operations to generate. Only reads are pre-ticked, so every write is
 * a deliberate choice.
 * @param {object} [opts]
 * @param {boolean} [opts.formsEnabled] - create/update need the forms addon
 */
export async function promptOps({ formsEnabled = true } = {}) {
    return checkbox({
        message: 'Operations to generate:',
        required: true,
        choices: OPERATIONS.map(({ key, label, isWrite }) => ({
            name: label,
            value: key,
            checked: !isWrite,
            disabled: !formsEnabled && needsForm([key]) ? '(requires React Hook Form + Zod)' : false,
        })),
    });
}

/**
 * Outer add-another loop for scaffold-time authoring of multiple entities.
 * Not used by `resource`, which only ever adds the single entity named on
 * the command line.
 */
export async function promptCrudEntities() {
    const entities = [];
    const usedNames = new Set();

    let addAnother = true;
    while (addAnother) {
        const entity = await promptCrudEntity(usedNames);
        entities.push(entity);
        usedNames.add(entity.name);

        addAnother = await confirm({
            message: 'Add another CRUD entity?',
            default: false,
        });
    }

    return entities;
}

/**
 * @param {Set<string>} usedNames - entity names already taken (in-session,
 *   or - for `resource` - already present in the project's manifest).
 * @param {object} [opts]
 * @param {string} [opts.presetName] - when given (the `resource <name>`
 *   case), replaces the live name prompt. May be plural ('reports') or
 *   singular ('report'). Validated via the same check the prompt's
 *   `validate` uses - throws immediately if invalid, so a bad/duplicate name
 *   never reaches the rest of the loop.
 * @param {string[]} [opts.ops] - operations from `--ops`; asked when omitted
 * @param {boolean} [opts.formsEnabled] - see promptOps()
 */
export async function promptCrudEntity(usedNames, { presetName, ops: presetOps, formsEnabled } = {}) {
    let name;
    let preset;
    let pluralDefault;

    if (presetName !== undefined) {
        const given = presetName.trim();
        const singular = singularize(given);
        for (const candidate of new Set([given, singular])) {
            const result = validateIdentifier('Entity name', candidate, usedNames);
            if (result !== true) throw new Error(result);
        }

        name = given;
        if (singular !== given) {
            pluralDefault = given;
            name = await input({
                message: 'Singular form (used in code names):',
                default: singular,
                validate: (value) => validateIdentifier('Entity name', value, usedNames),
            });
        }

        // `resource <name>` already fixes the name via the CLI arg - if it
        // happens to match a preset key, offer the shortcut instead of
        // forcing the full manual field-authoring loop.
        const matched = findCrudPreset(name);
        if (matched) {
            const usePreset = await confirm({
                message: `Found predefined fields for "${matched.label}" - use them?`,
                default: true,
            });
            if (usePreset) preset = matched;
        }
    } else {
        const choice = await select({
            message: 'Entity to add:',
            choices: [
                ...CRUD_PRESETS.map((p) => ({ name: p.label, value: p.key })),
                { name: 'Custom entity...', value: CUSTOM_ENTITY_CHOICE },
            ],
        });

        if (choice === CUSTOM_ENTITY_CHOICE) {
            name = await input({
                message: 'Entity name (singular, camelCase, e.g. "product"):',
                validate: (value) => validateIdentifier('Entity name', value, usedNames),
            });
        } else {
            preset = CRUD_PRESETS.find((p) => p.key === choice);
            const result = validateIdentifier('Entity name', preset.key, usedNames);
            if (result !== true) throw new Error(result);
            name = preset.key;
        }
    }

    const plural = await input({
        message: 'Plural form (used in URLs/labels):',
        default: pluralDefault ?? preset?.plural ?? `${name}s`,
    });

    const ops = presetOps ?? (await promptOps({ formsEnabled }));
    const hasList = ops.includes('list');

    // Pagination and list view only mean something on a list page.
    const pagination = hasList && await select({
        message: 'Pagination:',
        choices: [
            { name: 'Offset (page/pageSize)', value: 'offset' },
            { name: 'Cursor (infinite scroll)', value: 'cursor' },
        ],
        default: 'offset',
    });

    const listView = hasList && await select({
        message: 'List view:',
        choices: [
            { name: 'Table', value: 'table' },
            { name: 'Card grid', value: 'card' },
        ],
        default: 'table',
    });

    let fields;
    if (preset) {
        fields = preset.fields.map((field) => ({ ...field }));
        console.log(`  Using predefined fields for "${name}": ${fields.map((f) => f.name).join(', ')}`);
    } else {
        console.log(`  Now define fields for "${name}" (at least one required).`);
        fields = await promptCrudFields();
    }

    return {
        name,
        plural,
        ops,
        ...(hasList ? { pagination, listView, mockData: preset?.mockData } : {}),
        fields,
    };
}

export async function promptCrudFields() {
    const fields = [];
    const usedNames = new Set();

    let addAnother = true;
    while (addAnother) {
        const field = await promptCrudField(usedNames);
        fields.push(field);
        usedNames.add(field.name);

        addAnother = await confirm({
            message: 'Add another field?',
            default: false,
        });
    }

    return fields;
}

export async function promptCrudField(usedNames) {
    const name = await input({
        message: 'Field name (camelCase):',
        validate: (value) => validateIdentifier('Field name', value, usedNames),
    });

    const type = await select({
        message: `Type for "${name}":`,
        choices: [
            { name: 'string', value: 'string' },
            { name: 'number', value: 'number' },
            { name: 'boolean', value: 'boolean' },
            { name: 'date', value: 'date' },
            { name: 'enum', value: 'enum' },
            { name: 'relation', value: 'relation' },
        ],
    });

    const field = { name, type };

    if (type === 'enum') {
        const raw = await input({
            message: 'Enum values (comma-separated):',
            validate: (value) => {
                const values = value.split(',').map((v) => v.trim()).filter(Boolean);
                return values.length > 0 || 'Provide at least one value';
            },
        });
        field.values = raw.split(',').map((v) => v.trim()).filter(Boolean);
    }

    if (type === 'relation') {
        field.relatedEntity = await input({
            message: 'Related entity name (singular, e.g. "supplier"):',
            validate: (value) => (value.trim() ? true : 'Related entity name is required'),
        });
    }

    return field;
}
