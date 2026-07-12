/**
 * apiClientFiles
 * Writes the API client addon (design locked in PLAN.md §7c): a configured
 * axios instance with auth-refresh interceptors, a sonner toast-aware
 * wrapper on top of it, and case-conversion utilities for API responses.
 * All three live at fixed locations via PathResolver (axios/api-client/case
 * logical types), gated on config.apiClient which itself hard-requires
 * stateManagement === 'zustand' (enforced in prompt.js).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { writeRenderedFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/core');

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 */
export async function writeApiClientFiles(projectRoot, context) {
  await writeRenderedFile(
    projectRoot,
    path.join(TEMPLATES_DIR, 'lib/axios.ts.ejs'),
    `src/${context.path('axios')}.ts`,
    context
  );
  await writeRenderedFile(
    projectRoot,
    path.join(TEMPLATES_DIR, 'lib/apiClient.ts.ejs'),
    `src/${context.path('api-client')}.ts`,
    context
  );
  await writeRenderedFile(
    projectRoot,
    path.join(TEMPLATES_DIR, 'lib/case.ts.ejs'),
    `src/${context.path('case')}.ts`,
    context
  );
}
