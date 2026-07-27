/**
 * crudPrompts
 * CRUD entity/field authoring prompts (PLAN.md §7f/§7i/§7j) - shared by both
 * entry points ("one core implementation, two entry points", §7f): the
 * scaffold-time cascade in src/prompt.js, and the post-scaffold `add:crud`
 * command (src/core/addCrud.js).
 *
 * One-at-a-time loop, not a single structured input: @inquirer/prompts has
 * no reasonable "structured blob" widget for nested entity/field data, and a
 * raw JSON input() would be error-prone and out of step with every other
 * prompt in this file. Only the minimal+inferred fields are asked (entity
 * name/plural/pagination/listView, field name/type/values/relatedEntity) -
 * everything else (overrides, basePath, displayField) stays inference-driven
 * and programmatic-only for now, per "smart defaults over configuration
 * explosion" (PLAN.md §5.4).
 */
import { confirm, input, select } from '@inquirer/prompts';

export const NAME_PATTERN = /^[a-z][a-zA-Z0-9]*$/;

export function validateIdentifier(label, value, usedNames) {
    const trimmed = value.trim();
    if (!trimmed) return `${label} is required`;
    if (!NAME_PATTERN.test(trimmed)) return `${label} must be camelCase, starting with a lowercase letter`;
    if (usedNames?.has(trimmed)) return `"${trimmed}" is already used`;
    return true;
}

/**
 * Outer add-another loop for scaffold-time authoring of multiple entities.
 * Not used by `add:crud`, which only ever adds the single entity named on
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
 *   or - for `add:crud` - already present in the project's manifest).
 * @param {object} [opts]
 * @param {string} [opts.presetName] - when given (the `add:crud <entity>`
 *   case), skips the live name prompt and validates this value instead via
 *   the same check the prompt's `validate` uses - throws immediately if
 *   invalid, so a bad/duplicate name never reaches the rest of the loop.
 */
export async function promptCrudEntity(usedNames, { presetName } = {}) {
    let name;
    if (presetName !== undefined) {
        const result = validateIdentifier('Entity name', presetName, usedNames);
        if (result !== true) throw new Error(result);
        name = presetName.trim();
    } else {
        name = await input({
            message: 'Entity name (singular, camelCase, e.g. "product"):',
            validate: (value) => validateIdentifier('Entity name', value, usedNames),
        });
    }

    const plural = await input({
        message: 'Plural form (used in URLs/labels):',
        default: `${name}s`,
    });

    const pagination = await select({
        message: 'Pagination:',
        choices: [
            { name: 'Offset (page/pageSize)', value: 'offset' },
            { name: 'Cursor (infinite scroll)', value: 'cursor' },
        ],
        default: 'offset',
    });

    const listView = await select({
        message: 'List view:',
        choices: [
            { name: 'Table', value: 'table' },
            { name: 'Card grid', value: 'card' },
            { name: 'Both (toggleable)', value: 'both' },
        ],
        default: 'table',
    });

    console.log(`  Now define fields for "${name}" (at least one required).`);
    const fields = await promptCrudFields();

    return { name, plural, pagination, listView, fields };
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
