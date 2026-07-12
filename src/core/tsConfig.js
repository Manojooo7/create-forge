/**
 * Builds tsconfig.json / jsconfig.json objects.
 * Same @/* -> src/* alias in both, so the base config is shared;
 * only the emitted filename and a couple of strictness flags differ.
 */

function baseCompilerOptions(bundler) {
  const options = {
    target: 'ES2022',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    moduleResolution: 'Bundler',
    // Next.js does its own JSX transform and requires 'preserve' - it will
    // silently rewrite this on first build otherwise.
    jsx: bundler === 'next' ? 'preserve' : 'react-jsx',
    baseUrl: '.',
    paths: {
      '@/*': ['./src/*'],
    },
    resolveJsonModule: true,
    isolatedModules: true,
    skipLibCheck: true,
  };

  if (bundler === 'next') {
    options.allowJs = true;
    options.incremental = true;
    options.plugins = [{ name: 'next' }];
  }

  return options;
}

export function buildTsConfig(config) {
  const compilerOptions = {
    ...baseCompilerOptions(config.bundler),
    strict: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    noEmit: true,
    esModuleInterop: true,
    forceConsistentCasingInFileNames: true,
  };

  return {
    compilerOptions,
    include:
      config.bundler === 'next'
        ? ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts']
        : ['src', 'vite.config.ts'],
    exclude: ['node_modules'],
  };
}

export function buildJsConfig(config) {
  return {
    compilerOptions: {
      ...baseCompilerOptions(config.bundler),
      checkJs: false,
    },
    include: config.bundler === 'next' ? ['**/*.js', '**/*.jsx'] : ['src'],
    exclude: ['node_modules'],
  };
}
