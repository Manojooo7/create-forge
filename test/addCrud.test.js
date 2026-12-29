// Test: addCrudEntity (add:crud post-scaffold command, PLAN.md §7j) - the
// non-interactive guard branches only. The happy-path field-authoring loop
// hits live @inquirer/prompts calls (via promptCrudEntity) and isn't
// unit-tested under this codebase's existing flag-only convention (see
// prompt.test.js's header) - verified manually instead.
import assert from 'node:assert/strict';
import fs from 'fs-extra';
import path from 'node:path';
import os from 'node:os';
import { generateProject } from '../src/core/generate.js';
import { addCrudEntity, addEntity } from '../src/core/addCrud.js';
import { readManifest } from '../src/core/manifest.js';

const originalCwd = process.cwd();
process.chdir(await fs.mkdtemp(path.join(os.tmpdir(), 'create-forge-addcrud-test-')));
const tmpParent = process.cwd();

const baseConfig = {
  bundler: 'vite',
  router: 'app',
  pm: 'npm',
  language: 'typescript',
  folderStructure: 'modular',
  stateManagement: 'zustand',
  tanstackQuery: true,
  forms: true,
  tailwind: true,
  shadcn: true,
  apiClient: true,
};

try {
  // Missing manifest: a plain directory with no .create-forge.json.
  const noManifestDir = path.join(tmpParent, 'no-manifest');
  await fs.ensureDir(noManifestDir);
  let missingManifestThrew = false;
  try {
    await addCrudEntity(noManifestDir, 'product');
  } catch (e) {
    missingManifestThrew = true;
    assert(/No \.create-forge\.json found/.test(e.message), 'clear error when manifest is missing');
  }
  assert(missingManifestThrew, 'addCrudEntity throws when no manifest is present');

  // Missing required addon (shadcn off): scaffolded project is ineligible.
  const ineligibleConfig = { ...baseConfig, projectName: 'ineligible-app', shadcn: false };
  const ineligibleRoot = await generateProject(ineligibleConfig);
  let ineligibleThrew = false;
  try {
    await addCrudEntity(ineligibleRoot, 'product');
  } catch (e) {
    ineligibleThrew = true;
    assert(/require the following addon\(s\).*shadcn/.test(e.message), 'clear error naming the missing addon');
  }
  assert(ineligibleThrew, 'addCrudEntity throws when the project is missing a required addon');

  // Duplicate entity: the entity is already present in the manifest.
  const productFixture = {
    name: 'product',
    plural: 'products',
    pagination: 'offset',
    listView: 'table',
    fields: [{ name: 'name', type: 'string' }],
  };
  const withCrudConfig = { ...baseConfig, projectName: 'with-crud-app', crudEntities: [productFixture] };
  const withCrudRoot = await generateProject(withCrudConfig);
  let duplicateThrew = false;
  try {
    await addCrudEntity(withCrudRoot, 'product');
  } catch (e) {
    duplicateThrew = true;
    assert(/already used/.test(e.message), 'clear error when the entity name is already in the manifest');
  }
  assert(duplicateThrew, 'addCrudEntity throws when the entity already exists in the manifest');

  // The plural form of an existing entity is the same duplicate.
  await assert.rejects(addCrudEntity(withCrudRoot, 'products', { ops: ['list'] }), /already used/);

  // Without the forms addon, write forms are refused up front but reads work.
  const noFormsRoot = await generateProject({ ...baseConfig, projectName: 'no-forms-app', forms: false });
  await assert.rejects(addCrudEntity(noFormsRoot, 'reports', { ops: ['create'] }), /require the following addon\(s\).*forms/);

  const reportFields = [{ name: 'title', type: 'string' }];
  const readOnly = await addEntity(noFormsRoot, await readManifest(noFormsRoot), {
    name: 'report',
    plural: 'reports',
    ops: ['list', 'get'],
    fields: reportFields,
  });
  assert.deepEqual(readOnly.addedDependencies, ['@tanstack/react-table', 'react-router-dom']);
  assert.deepEqual(readOnly.unmountedComponents, []);
  assert.match(readOnly.routerInstructions, /path="\/reports"/);
  assert.match(readOnly.routerInstructions, /path="\/reports\/:id"/);
  assert.deepEqual((await readManifest(noFormsRoot)).crudEntities[0].ops, ['list', 'get'], 'manifest records the ops');

  // Writes only: no page, so no router/table, and the caller is told what to mount.
  const writesRoot = await generateProject({ ...baseConfig, projectName: 'writes-app' });
  const writesOnly = await addEntity(writesRoot, await readManifest(writesRoot), {
    name: 'report',
    plural: 'reports',
    ops: ['create', 'delete'],
    fields: reportFields,
  });
  assert.equal(writesOnly.routerInstructions, null);
  assert.deepEqual(writesOnly.addedDependencies, []);
  assert.deepEqual(writesOnly.unmountedComponents, ['ReportCreateDialog', 'ReportRowActions']);

  console.log('✓ addCrud tests passed');
} finally {
  process.chdir(originalCwd);
  await fs.remove(tmpParent);
}
