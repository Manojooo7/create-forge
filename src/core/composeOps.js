/**
 * composeOps
 * Builds the parts of a shared file (service, hook, row actions, ...) out of
 * one small fragment per selected operation, so no template needs to ask
 * "is this operation on?". Fragments live at
 * `templates/crud/ops/<op>/<slot>.ejs`; an operation with nothing to
 * contribute to a slot simply has no fragment there.
 *
 * Fragments declare what they need via `addImport()`, so a file's imports are
 * always exactly those of the operations in it.
 */
import fs from 'fs-extra';
import path from 'node:path';

import { renderTemplateFile } from './renderer.js';

/**
 * @param {string} opsDir - absolute path to templates/crud/ops
 * @param {object} context - EJS render context, including `entity`
 * @param {object} slots - { [slot]: separator placed between its fragments }
 * @returns {Promise<{ imports: string, slots: Record<string, string> }>}
 */
export async function composeOps(opsDir, context, slots) {
  const imports = createImportCollector();
  const composed = {};

  for (const [slot, separator] of Object.entries(slots)) {
    const fragments = [];
    for (const op of context.entity.ops) {
      const fragmentPath = path.join(opsDir, op, `${slot}.ejs`);
      if (await fs.pathExists(fragmentPath)) {
        fragments.push(await renderTemplateFile(fragmentPath, { ...context, addImport: imports.add }));
      }
    }
    composed[slot] = fragments.join(separator);
  }

  return { imports: imports.render(), slots: composed };
}

function createImportCollector() {
  const modules = new Map();

  return {
    /**
     * @param {string} from - module specifier
     * @param {string} name - named export, or the local name with `isDefault`
     * @param {{ type?: boolean, isDefault?: boolean }} [opts]
     */
    add(from, name, { type = false, isDefault = false } = {}) {
      const key = `${from}|${type}|${isDefault}`;
      if (!modules.has(key)) modules.set(key, { from, type, isDefault, names: new Set() });
      modules.get(key).names.add(name);
    },
    render() {
      return [...modules.values()]
        .map(({ from, type, isDefault, names }) => {
          const list = [...names].join(', ');
          return `import ${type ? 'type ' : ''}${isDefault ? list : `{ ${list} }`} from '${from}';\n`;
        })
        .join('');
    },
  };
}
