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

  // Vite entry files (Week 3)
  console.assert(await fs.pathExists(path.join(projectRoot, 'index.html')), 'index.html written for Vite');
  console.assert(await fs.pathExists(path.join(projectRoot, 'vite.config.ts')), 'vite.config.ts written for Vite+TS');
  console.assert(await fs.pathExists(path.join(projectRoot, 'src/main.tsx')), 'src/main.tsx written for Vite+TS');
  console.assert(await fs.pathExists(path.join(projectRoot, 'src/App.tsx')), 'src/App.tsx written for Vite+TS');
  console.assert(
    await fs.pathExists(path.join(projectRoot, 'src/vite-env.d.ts')),
    'src/vite-env.d.ts written for Vite+TS'
  );
  console.assert(
    await fs.pathExists(path.join(projectRoot, 'src/index.css')),
    'src/index.css written when tailwind=true'
  );
  console.assert(
    !(await fs.pathExists(path.join(jsProjectRoot, 'src/vite-env.d.ts'))),
    'src/vite-env.d.ts NOT written for Vite+JS'
  );

  // Next.js App Router entry files (Week 3)
  const nextAppConfig = {
    ...config,
    projectName: 'sample-next-app',
    bundler: 'next',
    router: 'app',
    shadcn: false,
  };
  const nextAppRoot = await generateProject(nextAppConfig);
  console.assert(await fs.pathExists(path.join(nextAppRoot, 'next.config.ts')), 'next.config.ts written');
  console.assert(await fs.pathExists(path.join(nextAppRoot, 'next-env.d.ts')), 'next-env.d.ts written for TS');
  console.assert(await fs.pathExists(path.join(nextAppRoot, 'src/app/layout.tsx')), 'src/app/layout.tsx written');
  console.assert(await fs.pathExists(path.join(nextAppRoot, 'src/app/page.tsx')), 'src/app/page.tsx written');
  console.assert(
    await fs.pathExists(path.join(nextAppRoot, 'src/app/globals.css')),
    'src/app/globals.css written when tailwind=true'
  );
  console.assert(
    await fs.pathExists(path.join(nextAppRoot, 'postcss.config.mjs')),
    'postcss.config.mjs written for Next+tailwind'
  );
  const nextAppTsConfig = await fs.readJson(path.join(nextAppRoot, 'tsconfig.json'));
  console.assert(
    nextAppTsConfig.compilerOptions.jsx === 'preserve',
    'Next tsconfig uses jsx: preserve (Next requires this, avoids its auto-rewrite)'
  );

  // Next.js Pages Router entry files (Week 3)
  const nextPagesConfig = { ...nextAppConfig, projectName: 'sample-next-pages', router: 'pages' };
  const nextPagesRoot = await generateProject(nextPagesConfig);
  console.assert(await fs.pathExists(path.join(nextPagesRoot, 'src/pages/_app.tsx')), 'src/pages/_app.tsx written');
  console.assert(
    await fs.pathExists(path.join(nextPagesRoot, 'src/pages/_document.tsx')),
    'src/pages/_document.tsx written'
  );
  console.assert(await fs.pathExists(path.join(nextPagesRoot, 'src/pages/index.tsx')), 'src/pages/index.tsx written');
  console.assert(
    await fs.pathExists(path.join(nextPagesRoot, 'src/styles/globals.css')),
    'src/styles/globals.css written when tailwind=true'
  );

  // shadcn bundle (Week 3): 17 components, minus form.tsx when forms=false
  const shadcnConfig = { ...config, projectName: 'sample-shadcn', shadcn: true, forms: false };
  const shadcnRoot = await generateProject(shadcnConfig);
  console.assert(await fs.pathExists(path.join(shadcnRoot, 'components.json')), 'components.json written');
  const shadcnComponents = [
    'button',
    'input',
    'label',
    'textarea',
    'card',
    'alert',
    'table',
    'checkbox',
    'radio-group',
    'select',
    'dialog',
    'alert-dialog',
    'sheet',
    'dropdown-menu',
    'popover',
    'sonner',
    'calendar',
  ];
  for (const name of shadcnComponents) {
    console.assert(
      await fs.pathExists(path.join(shadcnRoot, `src/components/ui/${name}.tsx`)),
      `src/components/ui/${name}.tsx written`
    );
  }
  console.assert(
    !(await fs.pathExists(path.join(shadcnRoot, 'src/components/ui/form.tsx'))),
    'form.tsx NOT written when forms=false (hard-depends on react-hook-form)'
  );

  const shadcnPkg = await fs.readJson(path.join(shadcnRoot, 'package.json'));
  console.assert(shadcnPkg.dependencies.tailwindcss === undefined, 'tailwindcss stays a devDependency');
  console.assert(shadcnPkg.devDependencies.tailwindcss !== undefined, 'shadcn=true implies tailwind devDependency');
  console.assert(
    shadcnPkg.dependencies['@radix-ui/react-dialog'] !== undefined,
    'radix dependency present when shadcn=true'
  );

  // shadcn + forms=true includes form.tsx
  const shadcnFormsConfig = { ...shadcnConfig, projectName: 'sample-shadcn-forms', forms: true };
  const shadcnFormsRoot = await generateProject(shadcnFormsConfig);
  console.assert(
    await fs.pathExists(path.join(shadcnFormsRoot, 'src/components/ui/form.tsx')),
    'form.tsx written when forms=true'
  );

  // Zustand authStore + React Query client (Week 4) - both on in the base `config`.
  console.assert(
    await fs.pathExists(path.join(projectRoot, 'src/store/authStore.ts')),
    'src/store/authStore.ts written when stateManagement=zustand'
  );
  console.assert(
    await fs.pathExists(path.join(projectRoot, 'src/lib/queryClient.ts')),
    'src/lib/queryClient.ts written when tanstackQuery=true'
  );
  const mainTsx = await fs.readFile(path.join(projectRoot, 'src/main.tsx'), 'utf-8');
  console.assert(
    /QueryClientProvider/.test(mainTsx),
    'Vite src/main.tsx wraps App in QueryClientProvider when tanstackQuery=true'
  );
  const nextAppLayout = await fs.readFile(path.join(nextAppRoot, 'src/app/layout.tsx'), 'utf-8');
  console.assert(
    await fs.pathExists(path.join(nextAppRoot, 'src/app/providers.tsx')),
    'src/app/providers.tsx written for Next App Router when tanstackQuery=true'
  );
  console.assert(/Providers/.test(nextAppLayout), 'Next App Router layout.tsx uses the Providers wrapper');
  const nextPagesApp = await fs.readFile(path.join(nextPagesRoot, 'src/pages/_app.tsx'), 'utf-8');
  console.assert(
    /QueryClientProvider/.test(nextPagesApp),
    'Next Pages Router _app.tsx wraps Component in QueryClientProvider when tanstackQuery=true'
  );

  // No React Query -> no queryClient/providers, and no stray provider wiring.
  const noQueryConfig = { ...config, projectName: 'sample-no-query', tanstackQuery: false };
  const noQueryRoot = await generateProject(noQueryConfig);
  console.assert(
    !(await fs.pathExists(path.join(noQueryRoot, 'src/lib/queryClient.ts'))),
    'src/lib/queryClient.ts NOT written when tanstackQuery=false'
  );

  // No Zustand -> no authStore, and API client must be unreachable (enforced in prompt.js,
  // but generate.js itself should never write it without config.apiClient set).
  const noZustandConfig = { ...config, projectName: 'sample-no-zustand', stateManagement: 'none', apiClient: false };
  const noZustandRoot = await generateProject(noZustandConfig);
  console.assert(
    !(await fs.pathExists(path.join(noZustandRoot, 'src/store/authStore.ts'))),
    'src/store/authStore.ts NOT written when stateManagement!=zustand'
  );

  // API client addon (Week 4, §7c): axios.ts + apiClient.ts + case.ts, hard-requires zustand.
  const apiClientConfig = { ...config, projectName: 'sample-api-client', apiClient: true, shadcn: false };
  const apiClientRoot = await generateProject(apiClientConfig);
  console.assert(
    await fs.pathExists(path.join(apiClientRoot, 'src/lib/axios.ts')),
    'src/lib/axios.ts written when apiClient=true'
  );
  console.assert(
    await fs.pathExists(path.join(apiClientRoot, 'src/lib/apiClient.ts')),
    'src/lib/apiClient.ts written when apiClient=true'
  );
  console.assert(
    await fs.pathExists(path.join(apiClientRoot, 'src/lib/case.ts')),
    'src/lib/case.ts written when apiClient=true'
  );
  const apiClientPkg = await fs.readJson(path.join(apiClientRoot, 'package.json'));
  console.assert(apiClientPkg.dependencies.axios !== undefined, 'axios dependency present when apiClient=true');
  console.assert(
    apiClientPkg.dependencies.sonner !== undefined,
    'sonner dependency present when apiClient=true even without shadcn'
  );
  const apiClientApp = await fs.readFile(path.join(apiClientRoot, 'src/App.tsx'), 'utf-8');
  console.assert(
    /from 'sonner'/.test(apiClientApp) && /<Toaster/.test(apiClientApp),
    'App.tsx mounts a bare sonner Toaster when apiClient=true and shadcn=false'
  );

  // Atomic folder structure (Week 4): type-first grouping, ui-component stays under components/ui.
  const atomicConfig = { ...config, projectName: 'sample-atomic', folderStructure: 'atomic' };
  const atomicRoot = await generateProject(atomicConfig);
  console.assert(await fs.pathExists(path.join(atomicRoot, 'src/lib/utils.ts')), 'atomic: lib/utils.ts unaffected');
  console.assert(
    await fs.pathExists(path.join(atomicRoot, 'src/store/authStore.ts')),
    'atomic: authStore still fixed at store/authStore.ts'
  );

  // CRUD generator (Phase 2, PLAN.md §7f) - engine proof against one hardcoded
  // Product entity (offset pagination, table listView, Modular structure).
  const productFixture = {
    name: 'product',
    plural: 'products',
    pagination: 'offset',
    listView: 'table',
    fields: [
      { name: 'name', type: 'string' },
      { name: 'description', type: 'string' },
      { name: 'price', type: 'number' },
      { name: 'status', type: 'enum', values: ['draft', 'published'] },
      { name: 'isActive', type: 'boolean' },
      { name: 'createdAt', type: 'date' },
    ],
  };

  const crudConfig = {
    ...config,
    projectName: 'sample-crud',
    forms: true,
    shadcn: true,
    apiClient: true,
    crudEntities: [productFixture],
  };
  const crudRoot = await generateProject(crudConfig);

  const crudFiles = [
    'src/features/product/validation.ts',
    'src/features/product/types/product.types.ts',
    'src/features/product/services/product.service.ts',
    'src/features/product/hooks/useProduct.ts',
    'src/features/product/columns.tsx',
    'src/features/product/filters.tsx',
    'src/features/product/components/ProductForm.tsx',
    'src/features/product/components/ProductDialog.tsx',
    'src/features/product/components/ProductRowActions.tsx',
    'src/features/product/components/ProductListPage.tsx',
    'src/store/productStore.ts',
    'src/components/DataTable.tsx',
    'src/components/data-table-column-header.tsx',
    'src/components/data-table-pagination.tsx',
    'src/components/data-table-view-options.tsx',
    'src/routes/products.tsx',
  ];
  for (const relPath of crudFiles) {
    console.assert(await fs.pathExists(path.join(crudRoot, relPath)), `${relPath} written for CRUD entity`);
  }

  const crudPkg = await fs.readJson(path.join(crudRoot, 'package.json'));
  console.assert(
    crudPkg.dependencies['@tanstack/react-table'] !== undefined,
    '@tanstack/react-table dependency present when a CRUD entity uses listView table'
  );
  console.assert(
    crudPkg.dependencies['react-router-dom'] !== undefined,
    'react-router-dom dependency present for Vite once a CRUD entity exists'
  );
  console.assert(
    pkg.dependencies['react-router-dom'] === undefined,
    'react-router-dom absent for a Vite project with no CRUD entities'
  );

  const columnsSource = await fs.readFile(path.join(crudRoot, 'src/features/product/columns.tsx'), 'utf-8');
  console.assert(/id: 'select'/.test(columnsSource), 'generated columns include a row-selection column');
  console.assert(/id: 'actions'/.test(columnsSource), 'generated columns include a row-actions column');

  const crudAppTsx = await fs.readFile(path.join(crudRoot, 'src/App.tsx'), 'utf-8');
  console.assert(/BrowserRouter/.test(crudAppTsx), 'Vite App.tsx wraps in BrowserRouter once a CRUD entity exists');
  console.assert(
    /<Route path="\/products"/.test(crudAppTsx),
    'Vite App.tsx registers a route for the CRUD entity'
  );

  const manifest = await fs.readJson(path.join(crudRoot, '.create-forge.json'));
  console.assert(manifest.crudEntities.length === 1, '.create-forge.json records the crud entities');
  console.assert(manifest.packageName === 'sample-crud', '.create-forge.json records the resolved packageName');
  console.assert(manifest.bundler === 'vite', '.create-forge.json records bundler');

  const formSource = await fs.readFile(
    path.join(crudRoot, 'src/features/product/components/ProductForm.tsx'),
    'utf-8'
  );
  console.assert(
    /formState\.isDirty/.test(formSource),
    'generated form checks formState.isDirty for the dirty-state guard'
  );

  console.assert(
    !(await fs.pathExists(path.join(crudRoot, 'src/pages'))) &&
      !(await fs.pathExists(path.join(crudRoot, 'src/app'))),
    "Vite's router (react-router-dom) doesn't use file-system routing - no src/pages or src/app"
  );

  const crudNextConfig = { ...crudConfig, projectName: 'sample-crud-next', bundler: 'next', router: 'app' };
  const crudNextRoot = await generateProject(crudNextConfig);
  console.assert(
    await fs.pathExists(path.join(crudNextRoot, 'src/app/products/page.tsx')),
    'CRUD route page written via RouterResolver for Next App Router'
  );

  // Card-grid list view (and generic fallback mock data for a non-preset
  // entity) - a "card"-only project must not pull in DataTable/react-table
  // at all, and must get a CardGrid instead of columns.tsx.
  const noteFixture = {
    name: 'note',
    plural: 'notes',
    pagination: 'offset',
    listView: 'card',
    fields: [
      { name: 'title', type: 'string' },
      { name: 'body', type: 'string' },
      { name: 'pinned', type: 'boolean' },
    ],
  };
  const cardConfig = { ...crudConfig, projectName: 'sample-crud-card', crudEntities: [noteFixture] };
  const cardRoot = await generateProject(cardConfig);
  console.assert(
    await fs.pathExists(path.join(cardRoot, 'src/features/note/components/NoteCardGrid.tsx')),
    'CardGrid written for a card-view entity'
  );
  console.assert(
    !(await fs.pathExists(path.join(cardRoot, 'src/features/note/columns.tsx'))),
    'columns.tsx NOT written for a card-view entity'
  );
  console.assert(
    await fs.pathExists(path.join(cardRoot, 'src/features/note/mock.ts')),
    'mock.ts written for a card-view (non-preset) entity too'
  );
  console.assert(
    !(await fs.pathExists(path.join(cardRoot, 'src/components/DataTable.tsx'))),
    'DataTable.tsx NOT written when every configured entity is card view'
  );
  const cardPkg = await fs.readJson(path.join(cardRoot, 'package.json'));
  console.assert(
    cardPkg.dependencies['@tanstack/react-table'] === undefined,
    '@tanstack/react-table NOT installed when every configured entity is card view'
  );

  console.assert(
    await fs.pathExists(path.join(crudRoot, 'src/features/product/mock.ts')),
    'mock.ts written for a table-view entity too'
  );

  // Missing-addon guard: CRUD entities require tanstackQuery/apiClient/forms/shadcn.
  let crudGuardThrew = false;
  try {
    await generateProject({ ...config, projectName: 'sample-crud-missing-addons', crudEntities: [productFixture] });
  } catch (e) {
    crudGuardThrew = true;
    console.assert(/require the following addon/.test(e.message), 'clear error when required addons are missing');
  }
  console.assert(crudGuardThrew, 'generateProject throws when CRUD entities are configured without required addons');

  console.log('✓ generate tests passed');
} finally {
  process.chdir(originalCwd);
  await fs.remove(tmpParent);
}
