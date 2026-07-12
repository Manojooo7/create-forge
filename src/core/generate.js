/**
 * generate
 * Orchestrates Week 2's core scaffolding: creates the project directory and
 * writes the bundler-agnostic core files (package.json, ts/jsconfig,
 * .gitignore, README, lib/utils). Bundler-specific templates (Vite/Next
 * entry files, shadcn components, Zustand/React Query wiring) land in
 * Weeks 3-4 and will reuse this same render -> derive -> write pipeline.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildContext } from './contextBuilder.js';
import { buildPackageJson } from './packageJson.js';
import { buildTsConfig, buildJsConfig } from './tsConfig.js';
import { renderTemplateFile } from './renderer.js';
import { deriveForLanguage } from './typeStrip.js';
import { ensureEmptyDir, writeProjectFile } from './fsWriter.js';
import { getInstallCommand, getRunCommand, getLockfileName, allLockfileNames } from './pmadapter.js';

const TEMPLATES_DIR = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../../templates');
const CORE_TEMPLATES_DIR = path.join(TEMPLATES_DIR, 'core');

/**
 * Scaffold the core (bundler-agnostic) project files for the given config.
 * @param {object} config - result of getConfig() from prompt.js
 * @returns {Promise<string>} absolute path to the generated project
 */
export async function generateProject(config) {
  const projectRoot = path.resolve(process.cwd(), config.projectName);
  await ensureEmptyDir(projectRoot);

  const context = {
    ...buildContext(config),
    pkg: buildPackageJson(config),
    tsConfig: buildTsConfig(config),
    jsConfig: buildJsConfig(config),
    installCommand: getInstallCommand(config.pm),
    runCommand: getRunCommand(config.pm),
    lockfileName: getLockfileName(config.pm),
    allLockfileNames: allLockfileNames(),
  };

  // package.json
  await writeProjectFile(
    projectRoot,
    'package.json',
    await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'package.json.ejs'), context)
  );

  // tsconfig.json / jsconfig.json
  if (context.isTypeScript) {
    await writeProjectFile(
      projectRoot,
      'tsconfig.json',
      await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'tsconfig.json.ejs'), context)
    );
  } else {
    await writeProjectFile(
      projectRoot,
      'jsconfig.json',
      await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'jsconfig.json.ejs'), context)
    );
  }

  // .gitignore
  await writeProjectFile(
    projectRoot,
    '.gitignore',
    await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'gitignore.ejs'), context)
  );

  // README.md
  await writeProjectFile(
    projectRoot,
    'README.md',
    await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'README.md.ejs'), context)
  );

  // src/lib/utils.ts (fixed location) -> derive to .js if language is javascript
  const utilsSource = await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'lib/utils.ts.ejs'), context);
  const utilsBase = context.path('lib-utils'); // 'lib/utils'
  const { source: derivedUtilsSource, filename: derivedUtilsFilename } = await deriveForLanguage({
    source: utilsSource,
    tsFilename: `${utilsBase}.ts`,
    language: config.language,
  });
  await writeProjectFile(projectRoot, path.join('src', derivedUtilsFilename), derivedUtilsSource);

  return projectRoot;
}
