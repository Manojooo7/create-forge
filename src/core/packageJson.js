/**
 * Builds the package.json object for a project config.
 * Returned as a plain object (not a string) so the template can
 * JSON.stringify it - avoids hand-rolling JSON with conditional commas in EJS.
 */
import { getInstallCommand } from './pmadapter.js';

export function buildPackageJson(config) {
  const { projectName, bundler, language, stateManagement, tanstackQuery, forms, tailwind, shadcn } = config;
  const isTypeScript = language === 'typescript';

  const scripts =
    bundler === 'next'
      ? { dev: 'next dev', build: 'next build', start: 'next start', lint: 'next lint' }
      : { dev: 'vite', build: 'vite build', preview: 'vite preview' };

  const dependencies = {
    react: '^19.0.0',
    'react-dom': '^19.0.0',
  };
  if (bundler === 'next') {
    dependencies.next = '^15.0.0';
  }
  if (stateManagement === 'zustand') {
    dependencies.zustand = 'latest';
  }
  if (stateManagement === 'redux') {
    dependencies['@reduxjs/toolkit'] = 'latest';
    dependencies['react-redux'] = 'latest';
  }
  if (tanstackQuery) {
    dependencies['@tanstack/react-query'] = '^5.0.0';
  }
  if (forms) {
    dependencies['react-hook-form'] = '^7.0.0';
    dependencies['@hookform/resolvers'] = 'latest';
    dependencies.zod = '^3.0.0';
  }
  if (tailwind || shadcn) {
    dependencies.clsx = 'latest';
    dependencies['tailwind-merge'] = 'latest';
  }
  if (shadcn) {
    dependencies['lucide-react'] = 'latest';
    dependencies['date-fns'] = 'latest';
    dependencies.sonner = 'latest';
    dependencies['react-day-picker'] = 'latest';
  }

  const devDependencies = {};
  if (tailwind) {
    devDependencies.tailwindcss = '^4.0.0';
    if (bundler === 'vite') {
      devDependencies['@tailwindcss/vite'] = '^4.0.0';
    }
  }
  if (bundler === 'vite') {
    devDependencies.vite = '^6.0.0';
    devDependencies['@vitejs/plugin-react'] = '^4.0.0';
  }
  if (isTypeScript) {
    devDependencies.typescript = '^5.0.0';
    devDependencies['@types/react'] = '^19.0.0';
    devDependencies['@types/react-dom'] = '^19.0.0';
    if (bundler === 'next') {
      devDependencies['@types/node'] = '^20.0.0';
    }
  }

  return {
    name: projectName,
    version: '0.1.0',
    private: true,
    type: 'module',
    engines: { node: '>=20.0.0' },
    scripts,
    dependencies: sortKeys(dependencies),
    devDependencies: sortKeys(devDependencies),
  };
}

function sortKeys(obj) {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}

/** Human-readable install command hint, PM-aware. */
export function installHint(pm) {
  return getInstallCommand(pm);
}
