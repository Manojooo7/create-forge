// Test: getConfig (prompt.js) config resolution
//
// Every scenario below supplies a flag for every question getConfig() can
// ask, so it never reaches an interactive select()/confirm()/input() call -
// this suite covers the Recommended/Custom branching and cascade logic the
// same way a fully non-interactive CLI invocation would (e.g. `--recommended
// --pm npm ...`). It does NOT cover the live-prompt code paths themselves
// (no @inquirer/prompts mocking here) - those are exercised manually per
// PLAN verification notes.
import { getConfig } from '../src/prompt.js';

process.env.npm_config_user_agent = 'npm/10.2.0 node/v20.0.0';

function baseFlags(overrides = {}) {
  return {
    bundler: 'next',
    recommended: false,
    router: 'app',
    pm: 'npm',
    language: 'typescript',
    folderStructure: 'modular',
    stateManagement: 'zustand',
    apiClient: false,
    tanstackQuery: false,
    forms: false,
    tailwind: true,
    shadcn: false,
    ...overrides,
  };
}

// Recommended mode (Next): every defaultable field left undefined so the
// RECOMMENDED_DEFAULTS.next bundle fills them in.
{
  const config = await getConfig(
    'test-app',
    baseFlags({
      recommended: true,
      router: undefined,
      pm: undefined,
      language: undefined,
      stateManagement: undefined,
      apiClient: undefined,
      tanstackQuery: undefined,
      forms: undefined,
      tailwind: undefined,
    })
  );
  console.assert(config.recommended === true, 'config.recommended reflects flags.recommended');
  console.assert(config.router === 'app', 'next recommended bundle defaults router to app');
  console.assert(config.pm === 'npm', 'recommended bundle defaults pm to detectPM()');
  console.assert(config.language === 'typescript', 'recommended bundle defaults language to typescript');
  console.assert(config.stateManagement === 'zustand', 'recommended bundle defaults stateManagement to zustand');
  console.assert(config.apiClient === true, 'recommended bundle defaults apiClient to true');
  console.assert(config.tanstackQuery === true, 'recommended bundle defaults tanstackQuery to true');
  console.assert(config.forms === true, 'recommended bundle defaults forms to true');
  console.assert(config.tailwind === true, 'recommended bundle defaults tailwind to true');
  console.assert(config.folderStructure === 'modular', 'folderStructure still comes from its own flag in recommended mode');
  console.assert(config.shadcn === false, 'shadcn still comes from its own flag in recommended mode');
}

// Recommended mode (Vite): router isn't part of the Vite bundle - it's fixed
// to 'app' unconditionally regardless of setup type.
{
  const config = await getConfig(
    'test-app',
    baseFlags({
      bundler: 'vite',
      recommended: true,
      router: undefined,
      language: undefined,
      stateManagement: undefined,
      apiClient: undefined,
      tanstackQuery: undefined,
      forms: undefined,
      tailwind: undefined,
    })
  );
  console.assert(config.router === 'app', 'vite router is always app, recommended or not');
  console.assert(config.language === 'typescript', 'vite recommended bundle defaults language to typescript');
  console.assert(config.apiClient === true, 'vite recommended bundle defaults apiClient to true');
}

// Explicit per-field flags win over the recommended defaults.
{
  const config = await getConfig(
    'test-app',
    baseFlags({
      recommended: true,
      tailwind: false,
      language: 'javascript',
    })
  );
  console.assert(config.tailwind === false, 'explicit --no-tailwind overrides the recommended default');
  console.assert(config.language === 'javascript', 'explicit --language overrides the recommended default');
}

// Cascade still applies in recommended mode: apiClient hard-requires
// zustand, so an explicit conflicting stateManagement flag gets silently
// forced to zustand (flag-driven path, no live cascade prompt).
{
  const config = await getConfig(
    'test-app',
    baseFlags({
      recommended: true,
      stateManagement: 'redux',
      apiClient: true,
    })
  );
  console.assert(
    config.stateManagement === 'zustand',
    'apiClient + conflicting stateManagement flag forces zustand silently, even in recommended mode'
  );
}

// shadcn -> tailwind cascade is unconditional, independent of setup type.
{
  const config = await getConfig(
    'test-app',
    baseFlags({
      recommended: true,
      shadcn: true,
      tailwind: false,
    })
  );
  console.assert(config.shadcn === true, 'shadcn flag respected');
  console.assert(config.tailwind === true, 'shadcn forces tailwind on even though --no-tailwind was passed');
}

// Custom mode: fully flag-driven config matches the flags verbatim, same as
// before the Recommended/Custom feature existed (regression check).
{
  const flags = baseFlags({ recommended: false });
  const config = await getConfig('test-app', flags);
  console.assert(config.recommended === false, 'config.recommended reflects flags.recommended (false)');
  console.assert(config.bundler === 'next', 'bundler respected');
  console.assert(config.router === 'app', 'router respected');
  console.assert(config.pm === 'npm', 'pm respected');
  console.assert(config.language === 'typescript', 'language respected');
  console.assert(config.folderStructure === 'modular', 'folderStructure respected');
  console.assert(config.stateManagement === 'zustand', 'stateManagement respected');
  console.assert(config.apiClient === false, 'apiClient respected');
  console.assert(config.tanstackQuery === false, 'tanstackQuery respected');
  console.assert(config.forms === false, 'forms respected');
  console.assert(config.tailwind === true, 'tailwind respected');
  console.assert(config.shadcn === false, 'shadcn respected');
}

// CRUD entities (PLAN.md §7i): flag-driven branches only - the actual
// entity/field authoring loop hits live prompts and isn't covered here (same
// limitation already documented at the top of this file for other addons).

// --no-crud skips entirely, even when all 4 required addons are enabled.
{
  const config = await getConfig(
    'test-app',
    baseFlags({ apiClient: true, tanstackQuery: true, forms: true, shadcn: true, crud: false })
  );
  console.assert(Array.isArray(config.crudEntities) && config.crudEntities.length === 0, '--no-crud yields an empty crudEntities array');
}

// Neither --crud nor --no-crud, and not all 4 required addons enabled ->
// silently skipped, no error, no prompt reached.
{
  const config = await getConfig(
    'test-app',
    baseFlags({ apiClient: false, tanstackQuery: true, forms: true, shadcn: true, crud: undefined })
  );
  console.assert(
    Array.isArray(config.crudEntities) && config.crudEntities.length === 0,
    'CRUD setup silently skipped when ineligible and flags.crud is undefined'
  );
}

// --crud with missing required addons throws immediately (fail fast, before
// any prompt or project generation).
{
  let threw = false;
  try {
    await getConfig('test-app', baseFlags({ apiClient: false, tanstackQuery: true, forms: true, shadcn: true, crud: true }));
  } catch (e) {
    threw = true;
    console.assert(/requires Tanstack Query, API client, React Hook Form, and shadcn/.test(e.message), 'clear error naming the missing requirement');
  }
  console.assert(threw, '--crud throws when required addons are not all enabled');
}

console.log('✓ prompt.js (getConfig) tests passed');
