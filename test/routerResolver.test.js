// Test: RouterResolver
import assert from 'node:assert/strict';
import { resolveRoutePath, resolveShellPath, hasRouter } from '../src/core/routerResolver.js';

// Vite has no router by default - and no file-system routing even once one's
// added, so a root/empty route still resolves to null.
assert(resolveRoutePath({ bundler: 'vite' }) === null, 'vite route resolves to null');
assert(resolveShellPath({ bundler: 'vite' }) === null, 'vite shell resolves to null');
assert(hasRouter('vite') === false, 'vite has no router by default');
assert(hasRouter('vite', false) === false, 'vite has no router when there are no CRUD entities');
assert(hasRouter('vite', true) === true, 'vite gets a router once a CRUD entity exists');
assert(hasRouter('next') === true, 'next always has a router');
assert(hasRouter('next', false) === true, 'next has a router regardless of CRUD entities');

// Vite + a named route (react-router-dom, PLAN.md §7f): a physical location
// for the route component, not file-system routing.
assert(
  resolveRoutePath({ bundler: 'vite', route: 'products' }) === 'routes/products',
  'vite+route "products" -> routes/products'
);

// Next App Router
assert(
  resolveRoutePath({ bundler: 'next', router: 'app' }) === 'app/page',
  'next+app root route -> app/page'
);
assert(
  resolveRoutePath({ bundler: 'next', router: 'app', route: 'about' }) === 'app/about/page',
  'next+app "about" route -> app/about/page'
);
assert(
  resolveShellPath({ bundler: 'next', router: 'app' }) === 'app/layout',
  'next+app shell -> app/layout'
);

// Next Pages Router
assert(
  resolveRoutePath({ bundler: 'next', router: 'pages' }) === 'pages/index',
  'next+pages root route -> pages/index'
);
assert(
  resolveRoutePath({ bundler: 'next', router: 'pages', route: 'about' }) === 'pages/about',
  'next+pages "about" route -> pages/about'
);
assert(
  resolveShellPath({ bundler: 'next', router: 'pages' }) === 'pages/_app',
  'next+pages shell -> pages/_app'
);

// Errors
assert.throws(() => resolveRoutePath({ bundler: 'next' }), /router must be/, 'next without router should throw');

console.log('✓ RouterResolver tests passed');
