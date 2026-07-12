/**
 * nextFiles
 * Writes the Next.js bundler entry files: next.config, next-env.d.ts,
 * postcss.config (Tailwind only), the router shell/page for whichever
 * router the project uses (App or Pages) - placement comes from
 * RouterResolver via context.shellPath()/routePath(), never hardcoded here -
 * and app/providers.tsx (App Router + React Query only): a 'use client'
 * wrapper for QueryClientProvider, since layout.tsx is a server component.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { writeRenderedFile, writePlainFile } from './templateWriter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates/next');

/**
 * @param {string} projectRoot - absolute path
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 */
export async function writeNextFiles(projectRoot, context) {
  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'next.config.ts.ejs'), 'next.config.ts', context);

  if (context.isTypeScript) {
    await writePlainFile(projectRoot, path.join(TEMPLATES_DIR, 'next-env.d.ts.ejs'), 'next-env.d.ts', context);
  }

  if (context.tailwind) {
    await writePlainFile(
      projectRoot,
      path.join(TEMPLATES_DIR, 'postcss.config.mjs.ejs'),
      'postcss.config.mjs',
      context
    );
  }

  const shellTsPath = `src/${context.shellPath()}.tsx`;
  const pageTsPath = `src/${context.routePath()}.tsx`;

  if (context.router === 'app') {
    if (context.tanstackQuery) {
      await writeRenderedFile(
        projectRoot,
        path.join(TEMPLATES_DIR, 'app/providers.tsx.ejs'),
        'src/app/providers.tsx',
        context
      );
    }
    await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'app/layout.tsx.ejs'), shellTsPath, context);
    await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'app/page.tsx.ejs'), pageTsPath, context);
    if (context.tailwind) {
      await writePlainFile(
        projectRoot,
        path.join(TEMPLATES_DIR, 'app/globals.css.ejs'),
        'src/app/globals.css',
        context
      );
    }
    return;
  }

  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'pages/_app.tsx.ejs'), shellTsPath, context);
  await writeRenderedFile(
    projectRoot,
    path.join(TEMPLATES_DIR, 'pages/_document.tsx.ejs'),
    'src/pages/_document.tsx',
    context
  );
  await writeRenderedFile(projectRoot, path.join(TEMPLATES_DIR, 'pages/index.tsx.ejs'), pageTsPath, context);
  if (context.tailwind) {
    await writePlainFile(
      projectRoot,
      path.join(TEMPLATES_DIR, 'pages/globals.css.ejs'),
      'src/styles/globals.css',
      context
    );
  }
}
