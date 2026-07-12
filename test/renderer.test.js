// Test: renderer + contextBuilder
import { renderTemplate } from '../src/core/renderer.js';
import { buildContext } from '../src/core/contextBuilder.js';

const config = {
  projectName: 'my-app',
  bundler: 'next',
  router: 'app',
  language: 'typescript',
  folderStructure: 'modular',
  pm: 'npm',
};

const ctx = buildContext(config);

console.assert(ctx.isTypeScript === true, 'isTypeScript true for typescript language');
console.assert(ctx.baseAlias === '@/*', 'baseAlias is @/*');
console.assert(ctx.hasRouter === true, 'hasRouter true for next');
console.assert(ctx.importPath('lib-utils') === '@/lib/utils', 'importPath helper works via bound resolver');
console.assert(
  ctx.path('component', { feature: 'order', name: 'OrderForm' }) === 'features/order/components/OrderForm',
  'path helper resolves component path'
);
console.assert(ctx.routePath() === 'app/page', 'routePath helper resolves root route');
console.assert(ctx.shellPath() === 'app/layout', 'shellPath helper resolves shell');

const rendered = renderTemplate(
  'import { cn } from "<%- importPath(\'lib-utils\') %>";\nexport const project = "<%= projectName %>";\n',
  ctx
);
console.assert(rendered.includes('from "@/lib/utils"'), 'template renders resolver-derived import');
console.assert(rendered.includes('project = "my-app"'), 'template renders config field');

console.log('✓ renderer/contextBuilder tests passed');
