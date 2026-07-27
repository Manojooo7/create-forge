// Test: manifest (.create-forge.json read/write, PLAN.md §7j)
import fs from 'fs-extra';
import path from 'node:path';
import os from 'node:os';
import { buildManifest, writeManifest, readManifest } from '../src/core/manifest.js';

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'create-forge-manifest-test-'));

try {
  const config = {
    bundler: 'vite',
    router: 'app',
    language: 'typescript',
    folderStructure: 'modular',
    stateManagement: 'zustand',
    tanstackQuery: true,
    forms: true,
    tailwind: true,
    shadcn: true,
    apiClient: true,
    pm: 'npm',
    crudEntities: [{ name: 'product', plural: 'products', pagination: 'offset', listView: 'table', fields: [] }],
  };
  const context = { packageName: 'sample-app' };

  const manifest = buildManifest(config, context);
  console.assert(manifest.bundler === 'vite', 'buildManifest carries bundler through');
  console.assert(manifest.packageManager === 'npm', 'buildManifest maps config.pm -> packageManager');
  console.assert(manifest.packageName === 'sample-app', 'buildManifest takes packageName from context');
  console.assert(manifest.crudEntities.length === 1, 'buildManifest carries crudEntities through');

  await writeManifest(tmpDir, manifest);
  console.assert(await fs.pathExists(path.join(tmpDir, '.create-forge.json')), '.create-forge.json written');

  const readBack = await readManifest(tmpDir);
  console.assert(readBack.bundler === 'vite', 'readManifest round-trips bundler');
  console.assert(readBack.crudEntities[0].name === 'product', 'readManifest round-trips crudEntities');

  // Missing manifest -> clear, refuse-to-guess error (not directory heuristics).
  const emptyDir = await fs.mkdtemp(path.join(os.tmpdir(), 'create-forge-manifest-empty-'));
  let threw = false;
  try {
    await readManifest(emptyDir);
  } catch (e) {
    threw = true;
    console.assert(/No \.create-forge\.json found/.test(e.message), 'clear error naming the missing manifest');
  }
  console.assert(threw, 'readManifest throws when no manifest is present');
  await fs.remove(emptyDir);

  console.log('✓ manifest tests passed');
} finally {
  await fs.remove(tmpDir);
}
