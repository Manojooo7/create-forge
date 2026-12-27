/**
 * contextBuilder
 * Builds the EJS render context for a given project config: the project
 * config fields themselves, plus resolver-bound helpers so templates can
 * ask "where does X live / what do I import" without hardcoding paths.
 */
import path from 'node:path';

import { resolvePath, resolveImport, getBaseAlias } from './pathResolver.js';
import { resolveRoutePath, resolveShellPath, hasRouter } from './routerResolver.js';
import { toPascalCase } from './entityResolver.js';
import { displayExpr, toLabel } from './fieldRules.js';
import { hasDetailPage, hasListPage, hasPage } from './operations.js';

/**
 * @param {object} config - result of getConfig() from prompt.js
 * @returns {object} context to pass into renderTemplate/renderTemplateFile
 */
export function buildContext(config) {
  const { bundler, router, folderStructure, language, projectName, crudEntities = [] } = config;

  return {
    ...config,
    isTypeScript: language === 'typescript',
    // Default addon flags so templates can reference them unconditionally
    // (EJS throws on an undefined variable, not just a falsy one) even when
    // a config object was built without going through prompt.js's full
    // question set.
    tanstackQuery: Boolean(config.tanstackQuery),
    forms: Boolean(config.forms),
    tailwind: Boolean(config.tailwind),
    shadcn: Boolean(config.shadcn),
    apiClient: Boolean(config.apiClient),
    // `projectName` may be a path (e.g. './apps/foo' or an absolute path) -
    // this is the sanitized basename for package.json `name`, <title>, etc.
    packageName: path.basename(projectName),
    baseAlias: getBaseAlias(),
    hasRouter: hasRouter(bundler, crudEntities.some(hasPage)),
    // Lightweight per-entity nav data (name/plural/pascalName/label) for
    // App.tsx's router nav (Vite) and the Next home page's nav links -
    // deliberately not full field-resolved entities (that's writeCrudEntity's
    // job); this only needs naming, not field inference.
    // Only entities with a list page are linkable.
    crudNavEntities: crudEntities.filter(hasListPage).map(toRouteEntity),
    crudDetailEntities: crudEntities.filter(hasDetailPage).map(toRouteEntity),

    // Bound helpers - templates call these instead of hardcoding paths.
    path: (logicalType, opts = {}) =>
      resolvePath({ structure: folderStructure, logicalType, ...opts }),
    importPath: (logicalType, opts = {}) =>
      resolveImport({ structure: folderStructure, logicalType, ...opts }),
    routePath: (route = '') => resolveRoutePath({ bundler, router, route }),
    shellPath: () => resolveShellPath({ bundler, router }),
    displayExpr,
  };
}

function toRouteEntity({ name, plural }) {
  return { name, plural, pascalName: toPascalCase(name), label: toLabel(plural) };
}
