/**
 * addCrud
 * `create-forge resource <name> [--ops list,get]` (PLAN.md §7j/§7m, also
 * reachable as `add:crud`) - post-scaffold resource addition. Reads
 * `.create-forge.json` to rebuild the render context without re-asking
 * bundler/language/folder-structure/etc., prompts only for what the command
 * line didn't say, then calls the *same* `writeCrudEntity()` the
 * scaffold-time batch writer uses.
 */
import fs from 'fs-extra';
import path from 'node:path';

import { readManifest, writeManifest } from './manifest.js';
import { buildContext } from './contextBuilder.js';
import { promptCrudEntity } from './crudPrompts.js';
import { assertRequiredAddons, writeCrudEntity, writeDataTable } from './crudFiles.js';
import { toPascalCase } from './entityResolver.js';
import { toLabel } from './fieldRules.js';
import { entityOps, hasDetailPage, hasListPage, hasPage, needsDataTable } from './operations.js';

const REACT_TABLE_VERSION = '^8.0.0';
const REACT_ROUTER_VERSION = '^7.0.0';

/**
 * @param {string} projectRoot - absolute path to an already-scaffolded
 *   create-forge project (typically process.cwd())
 * @param {string} resourceName - as passed on the CLI, plural or singular
 * @param {object} [opts]
 * @param {string[]} [opts.ops] - operations from `--ops`; asked when omitted
 * @returns {Promise<object>} see addEntity()
 */
export async function addCrudEntity(projectRoot, resourceName, { ops } = {}) {
  const manifest = await readManifest(projectRoot);
  // Fail before any prompt. With no --ops yet, check what every resource
  // needs; the operations prompt disables what the project can't support.
  assertRequiredAddons(ops ?? ['list'], manifest);

  const usedNames = new Set(manifest.crudEntities.map((entity) => entity.name));
  // Duplicate protection: re-running for an entity that already exists would
  // silently clobber hand-edited files.
  const entityConfig = await promptCrudEntity(usedNames, {
    presetName: resourceName,
    ops,
    formsEnabled: manifest.forms,
  });

  return addEntity(projectRoot, manifest, entityConfig);
}

/**
 * Non-interactive half of addCrudEntity(): write a fully specified entity
 * into an existing project and record it in the manifest.
 * @param {string} projectRoot - absolute path
 * @param {object} manifest - readManifest() result
 * @param {object} entityConfig - entity config, including `ops`
 * @returns {Promise<{ entityName: string, ops: string[], addedDependencies: string[], packageManager: string, routerInstructions: string|null, unmountedComponents: string[] }>}
 */
export async function addEntity(projectRoot, manifest, entityConfig) {
  assertRequiredAddons(entityOps(entityConfig), manifest);

  const hadAnyPages = manifest.crudEntities.some(hasPage);
  // Include the entity being added so hasRouter()/routePath() resolve the
  // same way they would if this entity had existed at scaffold time.
  const context = buildContext({
    ...manifest,
    projectName: manifest.packageName,
    crudEntities: [...manifest.crudEntities, entityConfig],
  });

  await writeCrudEntity(projectRoot, context, entityConfig);

  const addedDependencies = [];
  if (needsDataTable(entityConfig)) {
    await writeDataTable(projectRoot, context);
    if (await ensureDependency(projectRoot, '@tanstack/react-table', REACT_TABLE_VERSION)) {
      addedDependencies.push('@tanstack/react-table');
    }
  }

  // App.tsx isn't touched here - it may be hand-edited, and codemod-patching
  // JSX safely is out of scope. Vite gets manual wiring instructions instead
  // (Next's file-system router already picks the new pages up).
  let routerInstructions = null;
  if (manifest.bundler === 'vite' && hasPage(entityConfig)) {
    if (await ensureDependency(projectRoot, 'react-router-dom', REACT_ROUTER_VERSION)) {
      addedDependencies.push('react-router-dom');
    }
    routerInstructions = buildRouterInstructions({ context, entityConfig, hadAnyPages });
  }

  manifest.crudEntities = [...manifest.crudEntities, entityConfig];
  await writeManifest(projectRoot, manifest);

  return {
    entityName: entityConfig.name,
    ops: entityOps(entityConfig),
    addedDependencies,
    packageManager: manifest.packageManager,
    routerInstructions,
    unmountedComponents: findUnmountedComponents(entityConfig),
  };
}

/**
 * Write operations are triggered from the list page. Without one, their
 * components are generated but the developer has to place them.
 */
function findUnmountedComponents(entityConfig) {
  if (hasListPage(entityConfig)) return [];
  const ops = entityOps(entityConfig);
  const pascalName = toPascalCase(entityConfig.name);
  return [
    ...(ops.includes('create') ? [`${pascalName}CreateDialog`] : []),
    ...(ops.includes('update') || ops.includes('delete') ? [`${pascalName}RowActions`] : []),
  ];
}

/**
 * `packageJson.js` only adds a dependency when it's needed at *scaffold
 * time*. When `resource` introduces the same need later (a table view needing
 * `@tanstack/react-table`, or a Vite project's first resource page needing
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
 * Vite has no file-system router, so this builds the exact snippet the user
 * needs to paste into App.tsx for the pages just written.
 */
function buildRouterInstructions({ context, entityConfig, hadAnyPages }) {
  const { plural } = entityConfig;
  const pascalName = toPascalCase(entityConfig.name);
  const withList = hasListPage(entityConfig);
  const withDetail = hasDetailPage(entityConfig);

  const lines = hadAnyPages
    ? ['Add the new route(s) to App.tsx:', '']
    : [
        'This is the first resource page in this project - App.tsx needs to be wired up for routing:',
        '',
        `  import { BrowserRouter, ${withList ? 'Link, ' : ''}Route, Routes } from 'react-router-dom';`,
      ];

  if (withList) lines.push(`  import ${pascalName}Page from '@/${context.routePath(plural)}';`);
  if (withDetail) lines.push(`  import ${pascalName}DetailRoute from '@/${context.routePath(`${plural}/[id]`)}';`);
  lines.push('  ...');
  if (withList) {
    lines.push(`  <Link to="/${plural}">${toLabel(plural)}</Link>`);
    lines.push(`  <Route path="/${plural}" element={<${pascalName}Page />} />`);
  }
  if (withDetail) lines.push(`  <Route path="/${plural}/:id" element={<${pascalName}DetailRoute />} />`);

  return lines.join('\n');
}
