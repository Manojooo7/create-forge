/**
 * Builds the components.json object (shadcn/ui CLI config) for a project.
 * Not used to install the bundled 17 components (those are copied directly
 * into templates - locked decision, Option B), but keeps the project
 * compatible with `npx shadcn add <component>` for anything added later.
 */
export function buildComponentsJson(config) {
  const { bundler, language, tailwind, router } = config;

  let cssPath;
  if (bundler === 'next') {
    cssPath = router === 'app' ? 'src/app/globals.css' : 'src/styles/globals.css';
  } else {
    cssPath = 'src/index.css';
  }

  return {
    $schema: 'https://ui.shadcn.com/schema.json',
    style: 'new-york',
    rsc: bundler === 'next',
    tsx: language === 'typescript',
    tailwind: {
      config: '',
      css: tailwind ? cssPath : '',
      baseColor: 'neutral',
      cssVariables: true,
      prefix: '',
    },
    aliases: {
      components: '@/components',
      utils: '@/lib/utils',
      ui: '@/components/ui',
      lib: '@/lib',
      hooks: '@/hooks',
    },
  };
}
