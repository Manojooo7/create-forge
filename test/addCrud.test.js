// Test: addCrudEntity (add:crud post-scaffold command, PLAN.md §7j) - the
// non-interactive guard branches only. The happy-path field-authoring loop
// hits live @inquirer/prompts calls (via promptCrudEntity) and isn't
// unit-tested under this codebase's existing flag-only convention (see
// prompt.test.js's header) - verified manually instead.
import fs from 'fs-extra';
import path from 'node:path';
import os from 'node:os';
import { generateProject } from '../src/core/generate.js';
import { addCrudEntity } from '../src/core/addCrud.js';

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
    console.assert(/No \.create-forge\.json found/.test(e.message), 'clear error when manifest is missing');
  }
  console.assert(missingManifestThrew, 'addCrudEntity throws when no manifest is present');

  // Missing required addon (shadcn off): scaffolded project is ineligible.
  const ineligibleConfig = { ...baseConfig, projectName: 'ineligible-app', shadcn: false };
  const ineligibleRoot = await generateProject(ineligibleConfig);
  let ineligibleThrew = false;
  try {
    await addCrudEntity(ineligibleRoot, 'product');
  } catch (e) {
    ineligibleThrew = true;
    console.assert(/missing required addon\(s\).*shadcn/.test(e.message), 'clear error naming the missing addon');
  }
  console.assert(ineligibleThrew, 'addCrudEntity throws when the project is missing a required addon');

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
    console.assert(/already used/.test(e.message), 'clear error when the entity name is already in the manifest');
  }
  console.assert(duplicateThrew, 'addCrudEntity throws when the entity already exists in the manifest');

  console.log('✓ addCrud tests passed');
} finally {
  process.chdir(originalCwd);
  await fs.remove(tmpParent);
}
