/**
 * manifest
 * `.create-forge.json` I/O (PLAN.md §7f/§7j) - resolved config bookkeeping,
 * written once at scaffold time and read back by the post-scaffold `add:crud`
 * command so it can rebuild the render context without re-asking every
 * scaffold-time question. Has zero effect on the generated app itself.
 */
import fs from 'fs-extra';
import path from 'node:path';

const MANIFEST_FILENAME = '.create-forge.json';

/**
 * @param {object} config - result of getConfig() from prompt.js
 * @param {object} context - EJS render context from contextBuilder.buildContext()
 * @returns {object} manifest, ready for writeManifest()
 */
export function buildManifest(config, context) {
  return {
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
}

/**
 * @param {string} projectRoot - absolute path
 * @param {object} manifest
 */
export async function writeManifest(projectRoot, manifest) {
  await fs.writeFile(
    path.join(projectRoot, MANIFEST_FILENAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf-8'
  );
}

/**
 * @param {string} projectRoot - absolute path, expected to be a directory
 *   already scaffolded by create-forge
 * @returns {Promise<object>} the parsed manifest
 * @throws when no manifest is found - `add:crud` refuses to guess at project
 *   config via directory heuristics (PLAN.md §7f open item, locked in §7j).
 */
export async function readManifest(projectRoot) {
  const manifestPath = path.join(projectRoot, MANIFEST_FILENAME);
  if (!(await fs.pathExists(manifestPath))) {
    throw new Error(
      `No ${MANIFEST_FILENAME} found in this directory - run add:crud from inside a project scaffolded by create-forge.`
    );
  }
  return fs.readJson(manifestPath);
}
