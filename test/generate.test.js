// Test: generateProject (end-to-end core scaffold, writes to a temp dir)
import fs from 'fs-extra';
import path from 'node:path';
import os from 'node:os';
import { generateProject } from '../src/core/generate.js';

const originalCwd = process.cwd();
process.chdir(await fs.mkdtemp(path.join(os.tmpdir(), 'create-forge-test-')));
const tmpParent = process.cwd(); // resolved (macOS /tmp is a symlink to /private/tmp)

try {
  const config = {
    projectName: 'sample-app',
    bundler: 'vite',
    router: 'app',
    pm: 'npm',
    language: 'typescript',
    folderStructure: 'modular',
    stateManagement: 'zustand',
    tanstackQuery: true,
    forms: false,
    tailwind: true,
    shadcn: false,
  };

  const projectRoot = await generateProject(config);
  console.assert(projectRoot === path.join(tmpParent, 'sample-app'), 'returns the generated project path');

  console.assert(await fs.pathExists(path.join(projectRoot, 'package.json')), 'package.json written');
  console.assert(await fs.pathExists(path.join(projectRoot, 'tsconfig.json')), 'tsconfig.json written for TS');
  console.assert(
    !(await fs.pathExists(path.join(projectRoot, 'jsconfig.json'))),
    'jsconfig.json NOT written for TS'
  );
  console.assert(await fs.pathExists(path.join(projectRoot, '.gitignore')), '.gitignore written');
  console.assert(await fs.pathExists(path.join(projectRoot, 'README.md')), 'README.md written');
  console.assert(await fs.pathExists(path.join(projectRoot, 'src/lib/utils.ts')), 'src/lib/utils.ts written for TS');

  const pkg = await fs.readJson(path.join(projectRoot, 'package.json'));
  console.assert(pkg.name === 'sample-app', 'package.json name matches project name');
  console.assert(pkg.dependencies.zustand !== undefined, 'zustand dependency present');
  console.assert(pkg.dependencies['@tanstack/react-query'] !== undefined, 'react-query dependency present');
  console.assert(pkg.dependencies['react-hook-form'] === undefined, 'react-hook-form absent when forms=false');

  // Re-running into the same non-empty dir must refuse to clobber.
  let threw = false;
  try {
    await generateProject(config);
  } catch (e) {
    threw = true;
    console.assert(/already exists/.test(e.message), 'refuses to overwrite an existing non-empty project dir');
  }
  console.assert(threw, 'second generateProject() into the same dir throws');

  // JavaScript derivation path
  const jsConfig = { ...config, projectName: 'sample-app-js', language: 'javascript' };
  const jsProjectRoot = await generateProject(jsConfig);
  console.assert(await fs.pathExists(path.join(jsProjectRoot, 'jsconfig.json')), 'jsconfig.json written for JS');
  console.assert(await fs.pathExists(path.join(jsProjectRoot, 'src/lib/utils.js')), 'src/lib/utils.js written for JS');
  console.assert(
    !(await fs.pathExists(path.join(jsProjectRoot, 'src/lib/utils.ts'))),
    'src/lib/utils.ts NOT written for JS'
  );
  const utilsJs = await fs.readFile(path.join(jsProjectRoot, 'src/lib/utils.js'), 'utf-8');
  console.assert(!/type ClassValue/.test(utilsJs), 'type-only import stripped from derived JS');

  console.log('✓ generate tests passed');
} finally {
  process.chdir(originalCwd);
  await fs.remove(tmpParent);
}
