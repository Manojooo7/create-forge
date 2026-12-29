/**
 * shadcnFiles
 * Writes the 17 locked shadcn/ui components directly into the project
 * (Option B - bundled, not installed via the shadcn CLI). Placement comes
 * from PathResolver's 'ui-component' logical type, never hardcoded here.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { writeRenderedFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/shadcn');

const COMPONENTS = [
  'button',
  'input',
  'label',
  'textarea',
  'card',
  'alert',
  'table',
  'checkbox',
  'radio-group',
  'select',
  'dialog',
  'alert-dialog',
  'sheet',
  'dropdown-menu',
  'popover',
  'sonner',
  'calendar',
  'form',
];

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 */
export async function writeShadcnFiles(projectRoot, context) {
  // form.tsx hard-depends on react-hook-form, only installed when `forms` is on.
  const components = COMPONENTS.filter((name) => name !== 'form' || context.forms);

  for (const name of components) {
    const templatePath = path.join(TEMPLATES_DIR, `${name}.tsx.ejs`);
    const tsRelativePath = `src/${context.path('ui-component', { name })}.tsx`;
    await writeRenderedFile(projectRoot, templatePath, tsRelativePath, context);
  }
}
