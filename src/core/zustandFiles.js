/**
 * zustandFiles
 * Writes Zustand store templates. Only `authStore` exists so far (root-level,
 * fixed location via PathResolver's 'auth-store' logical type); per-feature
 * CRUD stores land in Phase 2 using the 'store' logical type instead.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { writeRenderedFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/core');

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 */
export async function writeZustandFiles(projectRoot, context) {
  const tsRelativePath = `src/${context.path('auth-store')}.ts`;
  await writeRenderedFile(
    projectRoot,
    path.join(TEMPLATES_DIR, 'store/authStore.ts.ejs'),
    tsRelativePath,
    context
  );
}
