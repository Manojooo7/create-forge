/**
 * RouterResolver
 * Resolves page placement for Next.js App vs Pages router.
 * Deliberately separate from PathResolver: router placement is about
 * *bundler routing conventions*, not folder structure (modular/atomic).
 */

/**
 * Resolve the physical path (relative to src/) for a route.
 * @param {object} opts
 * @param {'vite'|'next'} opts.bundler
 * @param {'app'|'pages'} [opts.router] - required when bundler === 'next'
 * @param {string} [opts.route] - route name, e.g. 'about' or 'order/[id]'; omit/'' for root
 * @returns {string|null} path relative to src/ (no extension); null for Vite (no router)
 */
export function resolveRoutePath({ bundler, router, route = '' }) {
  if (!bundler) {
    throw new Error('resolveRoutePath: bundler is required');
  }

  if (bundler === 'vite') {
    // Vite has no file-system router, but CRUD entities still need a
    // physical location for their route component - react-router-dom wires
    // these up explicitly in App.tsx (see writeCrudEntities/App.tsx.ejs)
    // rather than picking them up by convention like Next's routers do.
    const cleanRoute = route.replace(/^\/+|\/+$/g, '');
    return cleanRoute ? `routes/${cleanRoute}` : null;
  }

  if (bundler !== 'next') {
    throw new Error(`resolveRoutePath: unknown bundler "${bundler}"`);
  }

  if (router !== 'app' && router !== 'pages') {
    throw new Error('resolveRoutePath: router must be "app" or "pages" when bundler is "next"');
  }

  const cleanRoute = route.replace(/^\/+|\/+$/g, '');

  if (router === 'app') {
    return cleanRoute ? `app/${cleanRoute}/page` : 'app/page';
  }

  // pages router
  return cleanRoute ? `pages/${cleanRoute}` : 'pages/index';
}

/**
 * Resolve the root layout/app-shell file for the given bundler/router.
 * @param {object} opts
 * @param {'vite'|'next'} opts.bundler
 * @param {'app'|'pages'} [opts.router]
 * @returns {string|null} path relative to src/ (no extension); null for Vite
 */
export function resolveShellPath({ bundler, router }) {
  if (bundler === 'vite') {
    return null;
  }

  if (bundler !== 'next') {
    throw new Error(`resolveShellPath: unknown bundler "${bundler}"`);
  }

  if (router === 'app') {
    return 'app/layout';
  }
  if (router === 'pages') {
    return 'pages/_app';
  }

  throw new Error('resolveShellPath: router must be "app" or "pages" when bundler is "next"');
}

/**
 * Whether a bundler has a router wired up at all. Next always does
 * (file-system routing, App or Pages). Vite doesn't ship one by default -
 * react-router-dom is only added when there's actually something to route
 * to, so a plain Vite scaffold with no resource pages stays dependency-free.
 * @param {'vite'|'next'} bundler
 * @param {boolean} [hasPages] - whether any resource has a list or detail page
 * @returns {boolean}
 */
export function hasRouter(bundler, hasPages = false) {
  if (bundler === 'next') return true;
  if (bundler === 'vite') return hasPages;
  return false;
}
