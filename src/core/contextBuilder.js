/**
 * contextBuilder
 * Builds the EJS render context for a given project config: the project
 * config fields themselves, plus resolver-bound helpers so templates can
 * ask "where does X live / what do I import" without hardcoding paths.
 */
import path from 'node:path';

import { resolvePath, resolveImport, getBaseAlias } from './pathResolver.js';
import { resolveRoutePath, resolveShellPath, hasRouter } from './routerResolver.js';

/**
 * @param {object} config - result of getConfig() from prompt.js
 * @returns {object} context to pass into renderTemplate/renderTemplateFile
 */
export function buildContext(config) {
  const { bundler, router, folderStructure, language, projectName } = config;

  return {
    ...config,
    isTypeScript: language === 'typescript',
    // `projectName` may be a path (e.g. './apps/foo' or an absolute path) -
    // this is the sanitized basename for package.json `name`, <title>, etc.
    packageName: path.basename(projectName),
    baseAlias: getBaseAlias(),
    hasRouter: hasRouter(bundler),

    // Bound helpers - templates call these instead of hardcoding paths.
    path: (logicalType, opts = {}) =>
      resolvePath({ structure: folderStructure, logicalType, ...opts }),
    importPath: (logicalType, opts = {}) =>
      resolveImport({ structure: folderStructure, logicalType, ...opts }),
    routePath: (route = '') => resolveRoutePath({ bundler, router, route }),
    shellPath: () => resolveShellPath({ bundler, router }),
  };
}
