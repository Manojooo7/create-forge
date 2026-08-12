// Test: RouterResolver
import { resolveRoutePath, resolveShellPath, hasRouter } from '../src/core/routerResolver.js';

// Vite has no router by default - and no file-system routing even once one's
// added, so a root/empty route still resolves to null.
console.assert(resolveRoutePath({ bundler: 'vite' }) === null, 'vite route resolves to null');
console.assert(resolveShellPath({ bundler: 'vite' }) === null, 'vite shell resolves to null');
console.assert(hasRouter('vite') === false, 'vite has no router by default');
console.assert(hasRouter('vite', false) === false, 'vite has no router when there are no CRUD entities');
console.assert(hasRouter('vite', true) === true, 'vite gets a router once a CRUD entity exists');
console.assert(hasRouter('next') === true, 'next always has a router');
console.assert(hasRouter('next', false) === true, 'next has a router regardless of CRUD entities');

// Vite + a named route (react-router-dom, PLAN.md §7f): a physical location
// for the route component, not file-system routing.
console.assert(
  resolveRoutePath({ bundler: 'vite', route: 'products' }) === 'routes/products',
  'vite+route "products" -> routes/products'
);

// Next App Router
console.assert(
  resolveRoutePath({ bundler: 'next', router: 'app' }) === 'app/page',
  'next+app root route -> app/page'
);
console.assert(
  resolveRoutePath({ bundler: 'next', router: 'app', route: 'about' }) === 'app/about/page',
  'next+app "about" route -> app/about/page'
);
console.assert(
  resolveShellPath({ bundler: 'next', router: 'app' }) === 'app/layout',
  'next+app shell -> app/layout'
);

// Next Pages Router
console.assert(
  resolveRoutePath({ bundler: 'next', router: 'pages' }) === 'pages/index',
  'next+pages root route -> pages/index'
);
console.assert(
  resolveRoutePath({ bundler: 'next', router: 'pages', route: 'about' }) === 'pages/about',
  'next+pages "about" route -> pages/about'
);
console.assert(
  resolveShellPath({ bundler: 'next', router: 'pages' }) === 'pages/_app',
  'next+pages shell -> pages/_app'
);

// Errors
try {
  resolveRoutePath({ bundler: 'next' });
  console.assert(false, 'next without router should throw');
} catch (e) {
  console.assert(e instanceof Error, 'threw for missing router on next');
}

console.log('✓ RouterResolver tests passed');
