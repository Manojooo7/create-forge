/**
 * addCrud
 * `create-forge add:crud <entity>` (PLAN.md §7f/§7j) - post-scaffold CRUD
 * module addition. Reads `.create-forge.json` to rebuild the render context
 * without re-asking bundler/language/folder-structure/etc., prompts only for
 * the one named entity's fields, then calls the *same* `writeCrudEntity()`
 * the scaffold-time batch writer uses - one core implementation, two entry
 * points, matching the prompt-side reuse in crudPrompts.js.
 */
import fs from 'fs-extra';
import path from 'node:path';

import { readManifest, writeManifest } from './manifest.js';
import { buildContext } from './contextBuilder.js';
import { promptCrudEntity } from './crudPrompts.js';
import { writeCrudEntity, writeDataTable, REQUIRED_ADDONS } from './crudFiles.js';

const REACT_TABLE_VERSION = '^8.0.0';

/**
 * @param {string} projectRoot - absolute path to an already-scaffolded
 *   create-forge project (typically process.cwd())
 * @param {string} entityName - the entity to add, as passed on the CLI
 * @returns {Promise<{ entityName: string, reactTableAdded: boolean, packageManager: string }>}
 */
export async function addCrudEntity(projectRoot, entityName) {
  const manifest = await readManifest(projectRoot);

  const missingAddons = REQUIRED_ADDONS.filter((flag) => !manifest[flag]);
  if (missingAddons.length) {
    throw new Error(
      `This project is missing required addon(s) for CRUD entities: ${missingAddons.join(', ')}. ` +
        'Generated CRUD modules import react-query hooks, the apiClient/axios layer, react-hook-form+zod, ' +
        'and shadcn components directly - re-scaffold with these enabled to use add:crud.'
    );
  }

  const usedNames = new Set(manifest.crudEntities.map((entity) => entity.name));
  // Duplicate-entity protection: `component`/`store` outputs are
  // scaffolded-once/developer-owned (§7f's output table), so re-running
  // add:crud for an entity that already exists would silently clobber
  // hand-edited files. Validated here (throws before any live prompt) via
  // the same check the interactive name prompt itself uses.
  const entityConfig = await promptCrudEntity(usedNames, { presetName: entityName });

  const context = buildContext({ ...manifest, projectName: manifest.packageName });

  await writeCrudEntity(projectRoot, context, entityConfig);

  let reactTableAdded = false;
  if ((entityConfig.listView ?? 'table') !== 'card') {
    await writeDataTable(projectRoot, context);
    reactTableAdded = await ensureReactTableDependency(projectRoot);
  }

  manifest.crudEntities = [...manifest.crudEntities, entityConfig];
  await writeManifest(projectRoot, manifest);

  return {
    entityName: entityConfig.name,
    reactTableAdded,
    packageManager: manifest.packageManager,
  };
}

/**
 * `packageJson.js` only adds `@tanstack/react-table` when a *scaffold-time*
 * CRUD entity uses a table/both view. If a project was scaffolded with no
 * CRUD entities and add:crud later adds one that needs a table, the
 * generated files would import a package that was never installed - patch
 * package.json directly rather than leave that broken.
 * @param {string} projectRoot - absolute path
 * @returns {Promise<boolean>} whether the dependency was newly added
 */
async function ensureReactTableDependency(projectRoot) {
  const pkgPath = path.join(projectRoot, 'package.json');
  const pkg = await fs.readJson(pkgPath);

  if (pkg.dependencies?.['@tanstack/react-table']) {
    return false;
  }

  pkg.dependencies = { ...pkg.dependencies, '@tanstack/react-table': REACT_TABLE_VERSION };
  await fs.writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf-8');
  return true;
}
