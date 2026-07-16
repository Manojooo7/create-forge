/**
 * generate
 * Orchestrates project scaffolding: creates the project directory, writes
 * the bundler-agnostic core files (package.json, ts/jsconfig, .gitignore,
 * README, lib/utils), then dispatches to the bundler-specific file writer
 * (Vite entry files; Next.js App/Pages Router land in a Week 3 follow-up).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildContext } from './contextBuilder.js';
import { buildPackageJson } from './packageJson.js';
import { buildTsConfig, buildJsConfig } from './tsConfig.js';
import { buildComponentsJson } from './componentsJson.js';
import { renderTemplateFile } from './renderer.js';
import { deriveForLanguage } from './typeStrip.js';
import { ensureEmptyDir, writeProjectFile } from './fsWriter.js';
import { getInstallCommand, getRunCommand, getLockfileName, allLockfileNames } from './pmadapter.js';
import { writeViteFiles } from './viteFiles.js';
import { writeNextFiles } from './nextFiles.js';
import { writeShadcnFiles } from './shadcnFiles.js';
import { writeZustandFiles } from './zustandFiles.js';
import { writeApiClientFiles } from './apiClientFiles.js';
import { writeCrudEntities } from './crudFiles.js';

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
    componentsJson: buildComponentsJson(config),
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

  // src/lib/queryClient.ts (fixed location) -> only when React Query is on.
  if (config.tanstackQuery) {
    const queryClientSource = await renderTemplateFile(
      path.join(CORE_TEMPLATES_DIR, 'lib/queryClient.ts.ejs'),
      context
    );
    const queryClientBase = context.path('query-client'); // 'lib/queryClient'
    const { source: derivedQueryClientSource, filename: derivedQueryClientFilename } = await deriveForLanguage({
      source: queryClientSource,
      tsFilename: `${queryClientBase}.ts`,
      language: config.language,
    });
    await writeProjectFile(projectRoot, path.join('src', derivedQueryClientFilename), derivedQueryClientSource);
  }

  // src/lib/validation.ts (fixed location) -> only when forms addon is on.
  if (config.forms) {
    const validationSource = await renderTemplateFile(
      path.join(CORE_TEMPLATES_DIR, 'lib/validation.ts.ejs'),
      context
    );
    const validationBase = context.path('lib-validation'); // 'lib/validation'
    const { source: derivedValidationSource, filename: derivedValidationFilename } = await deriveForLanguage({
      source: validationSource,
      tsFilename: `${validationBase}.ts`,
      language: config.language,
    });
    await writeProjectFile(projectRoot, path.join('src', derivedValidationFilename), derivedValidationSource);
  }

  // src/store/authStore.ts (fixed location) -> only when Zustand is on.
  if (config.stateManagement === 'zustand') {
    await writeZustandFiles(projectRoot, context);
  }

  // src/lib/axios.ts + apiClient.ts + case.ts -> only when the API client
  // addon is on (hard-requires zustand, enforced during config resolution).
  if (config.apiClient) {
    await writeApiClientFiles(projectRoot, context);
  }

  // Bundler-specific entry files.
  if (config.bundler === 'vite') {
    await writeViteFiles(projectRoot, context);
  } else if (config.bundler === 'next') {
    await writeNextFiles(projectRoot, context);
  }

  if (config.shadcn) {
    await writeProjectFile(
      projectRoot,
      'components.json',
      await renderTemplateFile(path.join(CORE_TEMPLATES_DIR, 'components.json.ejs'), context)
    );
    await writeShadcnFiles(projectRoot, context);
  }

  // CRUD entities (Phase 2, PLAN.md §7f) - each entity generates its own
  // module through the existing PathResolver logical types; DataTable is
  // written once per project regardless of entity count.
  if (config.crudEntities?.length) {
    await writeCrudEntities(projectRoot, context, config.crudEntities);
  }

  // .create-forge.json manifest (PLAN.md §7f) - resolved config bookkeeping
  // so a future `add:crud` command can rebuild the render context without
  // re-asking every scaffold-time question. Has zero effect on the
  // generated app itself.
  const manifest = {
    bundler: config.bundler,
    router: config.router,
    language: config.language,
    folderStructure: config.folderStructure,
    stateManagement: config.stateManagement,
    tanstackQuery: Boolean(config.tanstackQuery),
    forms: Boolean(config.forms),
    tailwind: Boolean(config.tailwind),
    shadcn: Boolean(config.shadcn),
    apiClient: Boolean(config.apiClient),
    packageManager: config.pm,
    packageName: context.packageName,
    crudEntities: config.crudEntities ?? [],
  };
  await writeProjectFile(projectRoot, '.create-forge.json', `${JSON.stringify(manifest, null, 2)}\n`);

  return projectRoot;
}
