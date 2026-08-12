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
import { toPascalCase } from './entityResolver.js';
import { toLabel } from './fieldRules.js';

const REACT_TABLE_VERSION = '^8.0.0';
const REACT_ROUTER_VERSION = '^7.0.0';

/**
 * @param {string} projectRoot - absolute path to an already-scaffolded
 *   create-forge project (typically process.cwd())
 * @param {string} entityName - the entity to add, as passed on the CLI
 * @returns {Promise<{ entityName: string, reactTableAdded: boolean, packageManager: string, routerInstructions: string|null }>}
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

  const hadAnyCrudEntities = manifest.crudEntities.length > 0;
  // Include the entity being added so hasRouter()/routePath() resolve the
  // same way they would if this entity had existed at scaffold time -
  // otherwise the *first* add:crud on a router-less Vite project would
  // compute hasRouter=false and silently skip writing its route file.
  const context = buildContext({
    ...manifest,
    projectName: manifest.packageName,
    crudEntities: [...manifest.crudEntities, entityConfig],
  });

  await writeCrudEntity(projectRoot, context, entityConfig);

  let reactTableAdded = false;
  if ((entityConfig.listView ?? 'table') !== 'card') {
    await writeDataTable(projectRoot, context);
    reactTableAdded = await ensureDependency(projectRoot, '@tanstack/react-table', REACT_TABLE_VERSION);
  }

  // App.tsx isn't touched here - it may be hand-edited, and codemod-patching
  // JSX safely is out of scope. Vite gets manual wiring instructions instead
  // (Next's file-system router already picks the new route/page.tsx up with
  // no App-level change needed).
  let routerInstructions = null;
  if (manifest.bundler === 'vite') {
    const reactRouterAdded = await ensureDependency(projectRoot, 'react-router-dom', REACT_ROUTER_VERSION);
    routerInstructions = buildRouterInstructions({ context, entityConfig, hadAnyCrudEntities, reactRouterAdded });
  }

  manifest.crudEntities = [...manifest.crudEntities, entityConfig];
  await writeManifest(projectRoot, manifest);

  return {
    entityName: entityConfig.name,
    reactTableAdded,
    packageManager: manifest.packageManager,
    routerInstructions,
  };
}

/**
 * `packageJson.js` only adds a dependency when it's needed at *scaffold
 * time*. When add:crud introduces the same need later (a table view needing
 * `@tanstack/react-table`, or a Vite project's first CRUD entity needing
 * `react-router-dom`), the generated files would import a package that was
 * never installed - patch package.json directly rather than leave that
 * broken.
 * @param {string} projectRoot - absolute path
 * @param {string} name - dependency name
 * @param {string} version - semver range to add
 * @returns {Promise<boolean>} whether the dependency was newly added
 */
async function ensureDependency(projectRoot, name, version) {
  const pkgPath = path.join(projectRoot, 'package.json');
  const pkg = await fs.readJson(pkgPath);

  if (pkg.dependencies?.[name]) {
    return false;
  }

  pkg.dependencies = { ...pkg.dependencies, [name]: version };
  await fs.writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf-8');
  return true;
}

/**
 * Vite has no file-system router - `add:crud` writes the new entity's route
 * component (via writeCrudEntity -> context.hasRouter) but never touches
 * App.tsx itself, since it may be hand-edited. This builds the exact snippet
 * the user needs to paste in by hand.
 */
function buildRouterInstructions({ context, entityConfig, hadAnyCrudEntities, reactRouterAdded }) {
  const pascalName = toPascalCase(entityConfig.name);
  const label = toLabel(entityConfig.plural);
  const importPath = `@/${context.routePath(entityConfig.plural)}`;

  const lines = [];
  if (!hadAnyCrudEntities) {
    lines.push(
      reactRouterAdded
        ? 'This is the first CRUD entity in this project - react-router-dom was added to package.json (run your install command), and App.tsx needs to be wired up for routing:'
        : 'This is the first CRUD entity in this project - App.tsx needs to be wired up for routing:'
    );
    lines.push('');
    lines.push("  import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';");
  } else {
    lines.push('Add the new route to App.tsx:');
    lines.push('');
  }
  lines.push(`  import ${pascalName}Page from '${importPath}';`);
  lines.push('  ...');
  lines.push(`  <Link to="/${entityConfig.plural}">${label}</Link>`);
  lines.push(`  <Route path="/${entityConfig.plural}" element={<${pascalName}Page />} />`);

  return lines.join('\n');
}
