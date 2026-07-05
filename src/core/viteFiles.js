/**
 * viteFiles
 * Writes the Vite bundler entry files: index.html, vite.config, src/main,
 * src/App, src/vite-env.d.ts (TS only), and src/index.css (Tailwind only).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { writeRenderedFile, writePlainFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/vite');

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 */
export async function writeViteFiles(projectRoot, context) {
  await writePlainFile(projectRoot, path.join(TEMPLATES_DIR, 'index.html.ejs'), 'index.html', context);

  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'vite.config.ts.ejs'), 'vite.config.ts', context);
  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'main.tsx.ejs'), 'src/main.tsx', context);
  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'App.tsx.ejs'), 'src/App.tsx', context);

  if (context.isTypeScript) {
    await writePlainFile(projectRoot, path.join(TEMPLATES_DIR, 'vite-env.d.ts.ejs'), 'src/vite-env.d.ts', context);
  }

  if (context.tailwind) {
    await writePlainFile(projectRoot, path.join(TEMPLATES_DIR, 'index.css.ejs'), 'src/index.css', context);
  }
}
