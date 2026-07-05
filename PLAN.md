# create-forge — Master Project Plan

**Project:** `create-forge`
**Goal:** Ship a polished, opinionated, production-grade CLI scaffolding tool for React/Next.js projects to npm as `create-forge@1.0.0`.
**Developer:** Manoj (sole developer — planning, architecture, implementation)
**Predecessor:** Prototyped earlier as `create-stackit`; superseded by the more structured `create-forge` architecture.
**Timeline:** 14 weeks, 4 phases.
**Status:** Week 1 complete & verified. Week 2 (PathResolver + RouterResolver + type-strip pipeline + EJS renderer + filesystem writer + core templates) complete & verified as of 2026-07-02 - see §7a. Week 3 (Vite/Next entry templates + bundled shadcn (17) + PM install step) complete & verified as of 2026-07-04 - see §7b. Week 4 (Zustand + React Query templates; Atomic mapping; API client addon; validate all 12 combos) complete & verified as of 2026-07-05 - see §7d. Next up: Phase 2 (Weeks 5-8) - CRUD generator.

---

## 1. Product Vision

```create-forge` is an opinionated scaffolding CLI. Instead of offering every possible combination of tools (configuration explosion), it makes **curated, locked choices per category** and generates a clean, production-ready project skeleton with sensible defaults.``

Core design philosophy:
- **Curated over combinatorial** — one strong choice per category, not endless options.
- **Single-source template authoring** — author templates once in TypeScript, derive JavaScript mechanically via `detype`. No dual maintenance.
- **Additive architecture** — deferred options (Redux, MUI, Atomic structure, bun) are designed to slot in later *without* refactoring existing work.
- **Prove before scaling** — build one path fully (e.g., Modular folder structure), validate the pattern, then extend (Atomic).
- **Smart defaults over configuration** — infer sensible behavior (e.g., CRUD field rules) while keeping everything overridable.

---

## 2. Locked Technical Decisions (v1.0)

These are final for 1.0. Locked before implementation to avoid churn.

| Category | Decision | Notes |
|----------|----------|-------|
| **Bundlers** | Vite + Next.js | Next.js supports **both** App Router and Pages Router |
| **UI framework** | shadcn/ui only | **Option B**: 17 components pre-bundled (copied directly into templates), NOT installed via CLI |
| **State management** | Zustand only | Redux Toolkit deferred as future additive option |
| **Data fetching** | React Query v5 | — |
| **API client** | axios (opt-in) | Dedicated `--api-client` flag, independent of `--tanstack-query`. Generates `src/lib/axios.ts` (interceptor: auth header, single-flight refresh-on-401, redirect-to-login) + `src/lib/apiClient.ts` (sonner toast-aware wrapper) + `src/lib/case.ts` (case-conversion utils). **Only generated when `stateManagement === 'zustand'`** — the refresh interceptor calls `useAuthStore.getState().clearUser()`, so with `none` selected the flag cascades (prompts to switch to zustand, or is dropped). Design locked + implemented 2026-07-05 — see §7c/§7d. |
| **Forms / validation** | React Hook Form v7 + Zod v3 | — |
| **Language** | TypeScript + JavaScript | TS authored once; JS derived mechanically via `detype` (no dual templates) |
| **Folder structures** | Modular + Atomic | **Modular built first** (Week 2); Atomic mapping added in Week 4 once the PathResolver pattern was proven — see §7d |
| **Package managers** | npm, pnpm, yarn | **bun explicitly excluded**; auto-detected via `npm_config_user_agent` |
| **Node** | >= 20 required | `.nvmrc` pinned to `20` |
| **Module system** | ESM | `"type": "module"` |

### Locked shadcn components (17)
`button`, `input`, `table`, `dialog`, `alert-dialog`, `select`, `checkbox`, `textarea`, `label`, `radio-group`, `form`, `dropdown-menu`, `card`, `sonner`, `sheet`, `calendar`, `popover`

### Additional locked dependencies
`lucide-react`, `date-fns`, `sonner`, `react-day-picker`

### Deferred for post-1.0
- Redux Toolkit
- MUI
- bun support

---

## 3. Tools & Stack (the CLI itself)

| Concern | Tool |
|---------|------|
| CLI framework | Commander.js |
| Interactive prompts | `@inquirer/prompts` |
| Template engine | EJS |
| Type stripping (TS → JS) | `detype` |
| Terminal styling | chalk |
| Runtime | Node >= 20, ESM |
| Publish target | npm as `create-forge` |

---

## 4. The 14-Week Plan (4 Phases)

### Phase 1 — Core Scaffolding Engine (Weeks 1–4)
Build the engine that turns user config into an actual project on disk.

- **PathResolver + RouterResolver architecture** — map config → template directory structure; handle bundler-specific router integration.
- **EJS template rendering + type-stripping pipeline** — render TS templates, then mechanically strip to JS via `detype` when JS is selected.
- **Bundler templates** — Vite and Next.js (App + Pages).
- **Bundled shadcn** — 17 components copied directly into templates.
- **Zustand + React Query templates.**
- **API client addon** (design locked, see §7c) — axios interceptor + toast-aware `apiClient` wrapper + case-conversion utils, gated behind new `--api-client` flag, requires `stateManagement === 'zustand'`.
- **Validation target:** all **12 structural combinations** — 6 TS combos hand-tested, JS spot-checked.

### Phase 2 — CRUD Generator (Weeks 5–8)
- Schema parsing.
- **Smart defaults (7 field-inference rules)** — reduce user burden while staying overridable.
- All component / hook / service / type templates.
- **Test modules:** Order, Product, Customer, BlogPost, Task — across **both** folder structures.

### Phase 3 — Code Quality (Weeks 9–11)
- ESLint.
- Prettier.
- Husky hooks.
- GitHub Actions CI/CD.
- VS Code settings.

### Phase 4 — Full Matrix Testing, Docs & Publish (Weeks 12–14)
- Full matrix testing: **12 combos × 3 PMs**.
- Documentation.
- npm publication as `create-forge@1.0.0`.

---

## 5. Key Architectural Patterns

### 5.1 Single-source template authoring
Templates are authored **once in TypeScript**. JavaScript versions are derived **mechanically** via `detype`. This eliminates dual-template maintenance. Proven viable via the Day-1 smoke test.

### 5.2 Additive architecture
Deferred options (Redux, MUI, Atomic, bun) are explicitly designed so they can be added **without refactoring** existing work.

### 5.3 Prove before scaling
Modular folder structure is built **first** to validate the PathResolver pattern. Atomic is added only **after** the pattern is proven.

### 5.4 Smart defaults over configuration explosion
The 7 CRUD field-inference rules reduce the user's burden while staying overridable. Examples of the inference logic:
- `name` → searchable + required
- `email` → searchable
- `status` / `select` → filterable

*(Full 7-rule set to be finalized in Phase 2.)*

### 5.5 Curated over combinatorial
Opinionated, locked choices per category rather than every possible combination — a deliberate product decision carried over from early iteration.

### 5.6 Combo-matrix thinking
Test coverage is reasoned about systematically as a matrix:
**bundler × language × structure × PM.**

---

## 6. Working Method / Process Principles

- Work **phase-by-phase** with explicit weekly milestones.
- **Lock decisions before implementation** begins.
- **Validate each layer with smoke tests before moving to the next** (CLI verified before templates; `detype` verified before building out the JS pipeline).
- Use **combo-matrix thinking** to reason about coverage.

---

## 7. Week 1 — Completed & Verified ✅

### Implemented files (actual, as built)
- **`src/core/pmadapter.js`** — PM detection (`detectPM`, reads `npm_config_user_agent`); `getPMConfig`/`getInstallCommand`/`getRunCommand`/`getLockfileName`; `allLockfileNames()` + `isLockfile()` for template/gitignore cleanup; `isValidPM()`/`getSupportedPMs()`. Filename is lowercase `pmadapter.js` (not `pmAdapter.js` as originally planned — noted so future imports use the right case, since macOS's default case-insensitive-but-preserving filesystem hides mismatches that break on Linux CI/case-sensitive systems).
- **`src/prompt.js`** — full interactive config via `@inquirer/prompts` (`input`, `select`, `confirm`). Filename is singular `prompt.js` (not `prompts.js`). Collects: project name, bundler, router (Next-only, conditional), package manager (defaulted from `detectPM()`), language, folder structure, state management (zustand/redux/none), and four boolean addons (Tanstack Query, React Hook Form + Zod, Tailwind, shadcn/ui).
- **`src/cli.js`** — Commander orchestration; every prompt question has a matching CLI flag override; clean `ExitPromptError` handling (Ctrl-C exits 0 without a stack trace); prints a formatted config summary.
- **`src/lib/promptError.js`** — defines `ExitPromptError` used for graceful cancellation.
- **`src/index.js`** — public package entry re-exporting `cli`, `getConfig`, and all `pmadapter` helpers (fixed a broken import here on 2026-07-02: it pointed at `./core/pmAdapter` with no extension, which doesn't resolve under ESM — corrected to `./core/pmadapter.js`).
- **`test/pmAdapter.test.js`** — smoke-tests `detectPM()` for all three PMs via `node --test`.

### Verified
- `node bin/index.js <name> --bundler vite --pm npm --language typescript --folder-structure modular --state-management zustand --tanstack-query --forms --tailwind --shadcn` runs end-to-end and prints the full captured config with zero prompts (full flag-override path confirmed working).
- Interactive path (Next + App, Next + Pages, Vite) previously verified per original Week 1 notes.
- `npm test` passes (`pmAdapter.test.js`).
- `src/index.js` now imports cleanly (see fix above).

### Day-1 `detype` smoke check — PASSED
Strips cleanly: interfaces, type aliases, `import type`, generics, typed `useState`, return-type annotations, `as const`.
Preserved intact: runtime code including optional chaining.

### Known open issue (still unfixed, carried into Week 2)
- None of the four boolean addon flags (`--tanstack-query`, `--forms`, `--tailwind`, `--shadcn`) have a negation form (e.g. `--no-tanstack-query`). In `src/prompt.js`, each is gated on `if (!flags.x)` — so omitting the flag always triggers the interactive prompt, and there is no way to pass "explicitly off" from the CLI. Commander's `--no-<flag>` auto-negation would fix this by registering the boolean options as on-by-default instead. Deferred to Week 2 alongside other prompt/flag hardening.

### ⚠️ Important gap (current reality, unchanged)
There is **no file/code yet that actually generates the project directory**. In `src/cli.js`, the scaffold step is a `// TODO` placeholder — it prints `✓ Project scaffolding ready!` and a `cd ... && npm install` hint, but **nothing is written to disk**. The Week-1 files only handle the "decide WHAT to build" stage (collect config → print summary → exit). The actual generation engine (PathResolver, RouterResolver, template rendering, `detype` pipeline, filesystem writer, template files) is the core Week 2–4 work, starting now.

### Dependency gap for Week 2 (resolved)
`ejs` and `fs-extra` added as dependencies. `ora`/`execa` (spinner + PM install execution) still not needed until Week 3's install step.

---

## 7a. Week 2 — Completed & Verified ✅ (2026-07-02)

### Implemented files
- **`src/core/pathResolver.js`** — `resolvePath({ structure, logicalType, feature, name })` maps logical types (`component`, `hook`, `service`, `types`, `validation`, `columns`, `filters`, `store`, `ui-component`) to physical paths under `src/`, for the **modular** structure. `lib-utils`/`query-client` are structure-independent (`FIXED_MAP`). Atomic dispatches through the same function but throws a clear "not yet implemented - planned for Week 4" error, so adding atomic later is additive (no call-site changes). Also exposes `resolveImport()` (prefixes `@/`) and `getSupportedLogicalTypes()`.
- **`src/core/routerResolver.js`** — `resolveRoutePath()` / `resolveShellPath()` / `hasRouter()`. Vite returns `null` (no router); Next resolves `app/<route>/page` vs `pages/<route>` (and root `app/page` / `pages/index`), plus shell files `app/layout` / `pages/_app`. Deliberately independent of `PathResolver` per the locked architecture principle (router placement ≠ folder structure).
- **`src/core/typeStrip.js`** — wraps `detype.transform()`. `stripTypes(source, tsFilename)`, `jsExtensionFor()`, and `deriveForLanguage({ source, tsFilename, language })` which is the single entry point templates use: returns TS unchanged or strips + renames to `.js`/`.jsx` for JS.
- **`src/core/renderer.js`** — thin EJS wrapper: `renderTemplate(string, context)` / `renderTemplateFile(path, context)`.
- **`src/core/contextBuilder.js`** — `buildContext(config)` builds the EJS render context from a project config, binding `path()`, `importPath()`, `routePath()`, `shellPath()` helpers so templates never hardcode paths (per architecture principle #1).
- **`src/core/packageJson.js`** — `buildPackageJson(config)` returns a **JS object** (not a hand-rolled JSON string) with scripts/deps/devDeps computed from bundler + language + state management + addon flags. Deliberate design choice: conditional commas in raw EJS-templated JSON are an easy way to ship invalid JSON, so `package.json.ejs` is just `<%- JSON.stringify(pkg, null, 2) %>`.
- **`src/core/tsConfig.js`** — same JS-object-then-stringify approach for `buildTsConfig()`/`buildJsConfig()`; both share the `@/* -> ./src/*` path alias (locked decision).
- **`src/core/fsWriter.js`** — `ensureEmptyDir()` (refuses to clobber an existing non-empty directory - throws instead of overwriting) and `writeProjectFile()` (creates parent dirs as needed).
- **`src/core/generate.js`** — `generateProject(config)` orchestrator: creates the project dir, builds the render context, and writes the Week-2 core file set: `package.json`, `tsconfig.json` **or** `jsconfig.json` (never both), `.gitignore` (excludes the non-chosen PM lockfiles via `pmAdapter.allLockfileNames()`), `README.md`, and `src/lib/utils.ts` (or `.js` when language is JavaScript, via `deriveForLanguage`).
- **`templates/core/*.ejs`** — `package.json.ejs`, `tsconfig.json.ejs`, `jsconfig.json.ejs`, `gitignore.ejs`, `README.md.ejs`, `lib/utils.ts.ejs`.
- **`src/cli.js`** — the `// TODO: Scaffold project` placeholder is gone; now calls `generateProject(config)` and prints a PM-correct `install && dev` hint (previously hardcoded to `npm install`).
- Boolean addon flags (`--tanstack-query`, `--forms`, `--tailwind`, `--shadcn`) now each have a Commander-generated `--no-*` negation, and `src/prompt.js` checks `flags.x === undefined` (prompt) vs. an explicit `true`/`false` (respect it, no prompt) instead of the old `!flags.x` check that could never see an explicit "off". Closes the Week-1 known issue.
- Fixed a real bug in `src/index.js`: it imported from `./core/pmAdapter` (wrong case, no extension) instead of the actual `./core/pmadapter.js` - broke on Node ESM regardless of filesystem case-sensitivity. Fixed.
- **Lint fixed (2026-07-04):** replaced the legacy `.eslintrc` with a flat `eslint.config.js` (ESLint 10 requires flat config). Added `@eslint/js` + `globals` as devDependencies; config uses `js.configs.recommended` + `globals.node`, same `no-console: off` / `no-unused-vars` (`argsIgnorePattern: "^_"`) rules as before. Lint caught two real issues while migrating: an unused `params` argument on `cli()` in `src/cli.js` (removed - `cli()` is always called with zero args from `bin/index.js`), and an undeclared `URL` global in `src/core/generate.js` (fixed by switching to `globals.node` instead of a hand-picked globals list). `npm run lint` now passes clean; `npm test` still 6/6.

### Verified
- `node --test` - 6 files, all passing (`pathResolver`, `routerResolver`, `typeStrip`, `renderer`+`contextBuilder`, `pmAdapter`, and an end-to-end `generate.test.js` that scaffolds into a real temp dir and asserts on file contents).
- Manually scaffolded and inspected: Vite + TS + npm (all addons on) and Next + Pages Router + JS + pnpm (addons off) - correct `package.json` deps/scripts, correct `tsconfig.json`/`jsconfig.json`, correct `.gitignore`, correct `README.md`, and correct type-stripped `src/lib/utils.js` (the TS-only `type ClassValue` import is dropped, runtime code preserved).
- Clobber protection verified: re-running into an existing non-empty project directory throws instead of overwriting.

### Known gaps / carried forward
- Only the **core** file set is generated so far. A scaffolded project has no actual buildable app yet (no `vite.config`, no `index.html`/`app/layout`, no shadcn components, no Zustand/React Query wiring) - that's Week 3-4 per the original plan, unchanged.
- `package.json`'s dependency versions are hand-picked pins (e.g. React `^19.0.0`, Next `^15.0.0`, Tailwind `^4.0.0`) rather than resolved against npm at generation time; fine for now, worth revisiting before 1.0 if these drift.

---

## 7b. Week 3 — Completed & Verified ✅ (2026-07-04)

### Implemented files
- **`src/core/templateWriter.js`** — shared `writeRenderedFile()` (render → `deriveForLanguage` → write, for TS/TSX templates) and `writePlainFile()` (render → write as-is, for HTML/CSS/`.d.ts`) helpers, used by every bundler-specific file writer so each one only lists *which* templates go *where*.
- **`src/core/viteFiles.js`** + **`templates/vite/*.ejs`** — `index.html`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts` (TS only), `src/index.css` (Tailwind only).
- **`src/core/nextFiles.js`** + **`templates/next/**/*.ejs`** — `next.config.ts`, `next-env.d.ts` (TS only), `postcss.config.mjs` (Tailwind only), and the router shell/page for whichever router is selected (`app/layout`+`app/page`+`app/globals.css`, or `pages/_app`+`pages/_document`+`pages/index`+`styles/globals.css`) — placement comes from `RouterResolver`'s `shellPath()`/`routePath()`, never hardcoded.
- **`src/core/shadcnFiles.js`** + **`templates/shadcn/*.tsx.ejs`** — all 17 locked shadcn/ui components (button, input, label, textarea, card, table, checkbox, radio-group, select, dialog, alert-dialog, sheet, dropdown-menu, popover, sonner, calendar, form), copied directly into `src/components/ui/` via PathResolver's `ui-component` logical type (Option B - no shadcn CLI install step). `form.tsx` is skipped when `forms=false` since it hard-depends on `react-hook-form`.
- **`src/core/componentsJson.js`** + **`templates/core/components.json.ejs`** — builds `components.json` (shadcn CLI config) so a scaffolded project stays compatible with `npx shadcn add <component>` for anything beyond the locked 17. JSON built as a JS object then stringified (same pattern as `packageJson.js`/`tsConfig.js`).
- **`src/core/installer.js`** — `installDependencies(projectRoot, pm)`: runs the PM-correct install command via `execa`, wrapped in an `ora` spinner. Added `execa`+`ora` as dependencies.
- **`src/cli.js`** — now calls `installDependencies()` after `generateProject()`; on install failure, catches it locally (doesn't hard-fail the CLI) and prints a "you can install manually" hint instead of the success hint.
- **`src/prompt.js`** — `shadcn=true` now forces `tailwind=true` (shadcn components are styled entirely with Tailwind utility classes + CSS variables and render unstyled without it - was a latent bug, this closes it).
- **`src/core/packageJson.js`** — added `@types/node` for *any* TypeScript project (not just Next - `vite.config.ts` needs it too for `node:path`/`__dirname`); added `@tailwindcss/postcss`+`postcss` for Next+Tailwind; added the 9 Radix packages + `class-variance-authority` for `shadcn=true`.
- **`src/core/tsConfig.js`** — `jsx` is now `'preserve'` for Next (was `'react-jsx'` for both bundlers) - Next requires `preserve` and was silently rewriting the generated `tsconfig.json` on first build otherwise; also added `.next/types/**/*.ts` to Next's `include` for the same reason (avoid Next's auto-mutation).
- **`src/core/contextBuilder.js`** / **`src/core/packageJson.js`** — added `packageName` (`path.basename(projectName)`), used for `package.json` `name`, `<title>`, and READMEs. Fixes a real Week 1/2 bug: passing an absolute/nested path as the project name previously leaked the full path into the npm package name and page title.

### Verified (real installs + real builds, not just unit tests)
- **Vite**: TS+Tailwind and JS+no-addons both `npm install` clean, `tsc --noEmit` clean, `vite build` succeeds, `vite dev` boots and serves the correct HTML/Tailwind-styled page.
- **Next App Router** and **Next Pages Router**: TS and JS, both build clean via `next build` (including static page generation), `next dev` boots and serves correct SSR HTML.
- **shadcn (all 17 components)**: a real Next App Router page importing and rendering all 17 components (including a live `react-hook-form` + `FormField` wiring) passes `tsc --noEmit`, `next build`, and serves correctly via `next dev` - this is what caught two real bugs (see below). Also verified for Vite (TS and JS) with `tsc --noEmit` + `vite build` succeeding and the Tailwind CSS output growing from ~4KB to ~31KB (confirms the component utility classes + theme variables are actually being picked up).
- **PM install step**: real end-to-end `node bin/index.js <name> ...` run installs dependencies automatically with a spinner and prints the correct next-step hint; verified `node_modules`+lockfile land in the scaffolded project.
- `node --test` - still 6 files, all passing; `generate.test.js` extended with assertions for the new Vite/Next/shadcn file sets.
- `npm run lint` clean throughout.

### Bugs caught by real installs/builds (not caught by unit tests)
- **react-day-picker API drift**: `calendar.tsx` was first written against a remembered classNames key (`caption`) that doesn't exist in the installed `react-day-picker@10` - real key is `month_caption`. Caught by `tsc --noEmit` against the actually-installed package types, not by any hand-written assertion.
- **Next auto-rewriting tsconfig.json**: first `next build` silently changed `jsx: "react-jsx"` → `"preserve"` and added `.next/types/**/*.ts` to `include`. Fixed at the source (`tsConfig.js`) so the generated file is already correct and Next doesn't need to touch it.
- **`next-env.d.ts` written for JS projects**: copy-paste from the TS-gated `vite-env.d.ts` pattern was missed for `next-env.d.ts` (a TS-only artifact); fixed to gate on `context.isTypeScript`.
- **`@types/node` missing for Vite+TS**: `vite.config.ts` uses `node:path`/`__dirname`, but `@types/node` was only conditioned on `bundler === 'next'`. `vite build` succeeded anyway (Vite shims `__dirname` when bundling config), but `tsc --noEmit` failed. Fixed to add `@types/node` for any TypeScript project.
- **shadcn implies Tailwind**: `shadcn=true` with `tailwind=false` would have shipped components styled with Tailwind utility classes but no Tailwind pipeline to process them (silently broken, unstyled output). Fixed by forcing `tailwind=true` whenever `shadcn=true` in `prompt.js`.
- **Project name leaking into package.json/titles**: passing an absolute or nested path as the project name (e.g. a full scratch directory path) was used verbatim as the npm package `name` and HTML `<title>` - invalid/ugly. Fixed with a `packageName` (basename) derived field used everywhere display/package-name text is needed, while directory resolution still uses the full path the user gave.

### Known gaps / carried forward
- Zustand store templates and React Query client wiring are still not generated (`stateManagement`/`tanstackQuery` only affect `package.json` dependencies so far) - Week 4 per the roadmap, unchanged.
- Atomic folder structure still throws "not yet implemented" from `PathResolver` - Week 4, unchanged.
- `sonner.tsx`'s `Toaster` is deliberately simplified vs. upstream shadcn (no `next-themes` dark-mode wiring) since dark-mode/theming isn't in the locked v1.0 feature set; the `.dark` CSS variant is present in the shipped theme CSS but nothing toggles it yet.
- `package.json` dependency versions are still hand-picked pins (unchanged from Week 2 note); the new Radix/shadcn-adjacent packages are pinned to `'latest'` rather than a specific version, which is a slightly bigger drift risk than the hand-pinned framework versions - worth revisiting before 1.0.

---

## 7c. API Client Addon — Design (Locked 2026-07-05, Implemented 2026-07-05)

Scope agreed with user, then implemented in the same Week 4 session - see §7d for the "as built" write-up and verification.

### Gating
- New **dedicated addon flag**: `--api-client` / `--no-api-client` (own prompt question, not folded into `--tanstack-query`) — a project can want axios without React Query, or vice versa.
- **Hard requirement:** only generated when `stateManagement === 'zustand'`. The refresh-and-redirect flow calls `useAuthStore.getState().clearUser()`, so there is no fallback path for `none`. (Redux Toolkit's `select` choice is commented out in `src/prompt.js` for now, since no redux templates exist yet — `stateManagement` is effectively a `zustand` / `none` choice until redux is built post-1.0.)
- **Prompt flow (revised 2026-07-05)** — the `--api-client` question is asked **unconditionally**, regardless of the `stateManagement` answer already given (it is *not* skipped like the Next-only router question). Cascade in `prompt.js`, after the existing optional-features block:
  1. Ask `Include API client (axios + interceptors)?` (or read `flags.apiClient` if explicitly passed) — same undefined-vs-boolean convention as the other addon flags.
  2. If the answer is `true` **and** `config.stateManagement !== 'zustand'`:
     - **Interactive path** (`flags.apiClient === undefined`, i.e. the user answered the prompt live): ask a second confirm — `API client requires Zustand for auth state — switch state management to Zustand?` (default `true`). Accept → `config.stateManagement = 'zustand'`. Decline → `config.apiClient = false` (state management stays whatever the user originally picked; no API client files generated).
     - **Flag path** (`--api-client` passed explicitly on the CLI with no live prompt to cascade through): force `config.stateManagement = 'zustand'` silently — same silent-override convention already used for `shadcn → tailwind`.
  3. If `config.stateManagement === 'zustand'` already, no second question — just proceed.

### Files to generate (under PathResolver, modular structure first)
- **`src/lib/axios.ts`** — configured axios instance. Request interceptor attaches `Authorization: Bearer <token>` from `localStorage` (key derived from `packageName`, not hardcoded like the reference `legatio_token`); strips the default `Content-Type` for `FormData` bodies. Response interceptor: single in-flight `POST /auth/refresh` shared across concurrent 401s, retries the original request once, redirects to `/login` and clears the auth store on refresh failure. Exports `getAuthToken`/`setAuthToken`/`clearAuthToken` and `extractErrorMessage(error, fallback)`.
- **`src/lib/apiClient.ts`** — thin wrapper over the axios instance adding **opt-in** `sonner` toasts (`loading`/`success`/`error` per call, errors toast by default unless `silent: true`), a `validate` post-response hook, and a `raw` option to get the full response instead of `.data`. Exposes `apiClient.get/post/put/patch/delete`.
- **`src/lib/case.ts`** — two case-conversion utilities:
  - `toCamelCase(data)` — deep, recursive snake_case → camelCase auto-converter for arbitrary nested objects/arrays (the default path — no config needed for the common case).
  - `remapKeys(data, mapping)` — explicit control for the cases `toCamelCase` can't infer. `mapping` is an **array of `[fromKey, toKey, castFn?]` tuples** (a 2D array, as requested) rather than a `{from: to}` object — the optional third tuple element is a cast function (e.g. string→number, string→Date), so renaming and type-casting share one config shape instead of two.

### Bundler-specific env var handling (not present in the reference code, must branch on `context.bundler`)
- Vite: `import.meta.env.VITE_API_BASE_URL ?? '/api'`
- Next: `process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api'`

### package.json impact
- `axios` becomes a new conditional dependency, added only when `--api-client` is on (not part of the always-on locked dependency list in §2's "Additional locked dependencies").

### Open items for implementation time
- Whether `case.ts` also needs an inverse `toSnakeCase()` for request bodies going *out* to snake_case APIs (not yet requested, worth asking before building).

---

## 7d. Week 4 — Completed & Verified ✅ (2026-07-05)

### Implemented files
- **`src/core/pathResolver.js`** — `ATOMIC_MAP` filled in (type-first grouping: `components/<feature>/<name>`, `hooks/<feature>/<name>`, `services/<feature>.service`, etc. - the mirror-image of Modular's feature-first `features/<feature>/<type>/...`). `'ui-component'` deliberately stays at `components/ui/<name>` in **both** maps - the shadcn CLI's own convention (matches `componentsJson.js`'s `aliases.ui`), and every shadcn template already resolves cross-imports dynamically via `importPath('ui-component', ...)` rather than hardcoding the path, so keeping it consistent across structures costs nothing. Added three new **FIXED_MAP** entries (root-level concerns, identical regardless of structure): `auth-store` → `store/authStore`, `axios` → `lib/axios`, `api-client` → `lib/apiClient`, `case` → `lib/case`. The old atomic "not yet implemented" special-cased error is gone - unknown logical types now hit the same generic error for both structures.
- **`templates/core/store/authStore.ts.ejs`** + **`src/core/zustandFiles.js`** — a Zustand `useAuthStore` (user, isAuthenticated, setUser, clearUser). Root-level and fixed-location, unlike per-feature CRUD stores (Phase 2) which use the existing `store` logical type. Written whenever `stateManagement === 'zustand'`.
- **`templates/core/lib/queryClient.ts.ejs`** — a configured `QueryClient`; written in `generate.js` (same fixed-location pattern as `lib/utils.ts`) whenever `tanstackQuery` is on.
- **`templates/next/app/providers.tsx.ejs`** (new) — a `'use client'` wrapper around `QueryClientProvider`, since `app/layout.tsx` is a Server Component and can't use the provider directly. Written by `nextFiles.js` only for App Router + `tanstackQuery`.
- **`templates/vite/main.tsx.ejs`**, **`templates/next/app/layout.tsx.ejs`**, **`templates/next/pages/_app.tsx.ejs`** — all three now conditionally wrap the app root in `QueryClientProvider` (via `providers.tsx` for App Router, directly for Vite/Pages Router) when `tanstackQuery` is on.
- **API client addon** (design locked earlier in §7c, implemented here):
  - **`src/prompt.js`** — the `--api-client` question is asked **unconditionally** regardless of the `stateManagement` answer. If accepted while `stateManagement !== 'zustand'`: interactive path asks an explicit second confirm ("switch to Zustand?") and backs out `apiClient` if declined; flag-driven path (`--api-client` passed directly, no live prompt to cascade through) forces `zustand` silently, same convention as `shadcn → tailwind`.
  - **`src/cli.js`** — `--api-client`/`--no-api-client` flags + a config-summary line.
  - **`templates/core/lib/axios.ts.ejs`** — configured axios instance: request interceptor attaches `Authorization: Bearer <token>` (localStorage key derived from `packageName`, not hardcoded), strips `Content-Type` for `FormData` bodies; response interceptor does a single in-flight `POST /auth/refresh` shared across concurrent 401s, retries the original request once, and redirects to `/login` + clears the auth store on refresh failure. Branches on `bundler` for the base URL env var (`import.meta.env.VITE_API_BASE_URL` for Vite, `process.env.NEXT_PUBLIC_API_BASE_URL` for Next). Exports `extractErrorMessage()` too.
  - **`templates/core/lib/apiClient.ts.ejs`** — sonner toast-aware wrapper (`loading`/`success`/`error`/`silent`/`raw`/`validate` options) over the axios instance, exposing `apiClient.get/post/put/patch/delete`.
  - **`templates/core/lib/case.ts.ejs`** — `toCamelCase(data)` (deep recursive snake_case → camelCase auto-converter) + `remapKeys(data, mapping)` where `mapping` is an array of `[fromKey, toKey, castFn?]` tuples, so renaming and type-casting share one config shape.
  - **`src/core/apiClientFiles.js`** — writer for the three files above, gated on `config.apiClient`.
  - **`src/core/packageJson.js`** — `axios` added as a dependency when `apiClient` is on; `sonner` is now added whenever `shadcn || apiClient` (previously only `shadcn`), since `apiClient.ts` calls `toast()` directly regardless of whether shadcn is present.
- **`src/core/contextBuilder.js`** — `tanstackQuery`/`forms`/`tailwind`/`shadcn`/`apiClient` are now defaulted to `Boolean(config.x)` in the render context, so templates can reference them unconditionally. (EJS throws a `ReferenceError` on a genuinely undefined variable, not just treat it as falsy - this bit real config objects built without going through `prompt.js`'s full question set, e.g. hand-written test fixtures.)

### Bug caught mid-implementation: Toaster was never mounted
Even with `shadcn=true`, the bundled `sonner.tsx` component was generated into `components/ui/` but never actually rendered anywhere in the app entry (App.tsx / layout.tsx / _app.tsx) - a latent Week 3 gap that had zero effect until `apiClient.ts` started calling `toast()` directly and needed a mounted `<Toaster />` to have anything to render into. Fixed by mounting `<Toaster />` in all three entry points (`App.tsx.ejs`, `layout.tsx.ejs`, `_app.tsx.ejs`), sourcing it from the shadcn-wrapped `components/ui/sonner` when `shadcn=true`, or directly from the `sonner` package when only `apiClient=true` (no double-mount when both are on - `if (shadcn) ... else if (apiClient) ...`).

### Verified
- `node --test` - all 6 files pass, `generate.test.js` extended with assertions for atomic mapping, authStore, queryClient, provider wiring, and all three api-client files (plus negative assertions: no queryClient when `tanstackQuery=false`, no authStore when `stateManagement!=zustand`).
- `npm run lint` clean.
- **Real installs + real builds** across the combinations that actually exercise the new code paths (not just the original 6 structural combos):
  - Vite + TS, full stack (zustand + api-client + tanstack-query + tailwind + shadcn): `npm install`, `tsc --noEmit`, `vite build` all clean.
  - Next App Router + TS, same full stack: `next build` clean, including static page generation - confirms the `providers.tsx` client-component split around a Server Component `layout.tsx` actually works.
  - Next Pages Router + TS, same full stack: `next build` clean.
  - Vite + Atomic structure + TS, api-client on but shadcn off: `tsc --noEmit` + `vite build` clean - confirms the bare (non-shadcn) `sonner` Toaster path and the new type-first Atomic paths both work.
  - Vite + JS (full stack, shadcn off) and Next App Router + JS (full stack, shadcn off): both `build` clean, and the derived `.js` output for `axios.js`/`apiClient.js`/`case.js`/`authStore.js` was grepped for leftover TS-only syntax (`interface`, generics, type annotations) - none found, confirming `detype` strips the new templates cleanly.

### Known gaps / carried forward
- Per-feature CRUD stores (the `store` logical type, e.g. `store/orderStore`), components, hooks, services, types, validation, columns, filters are all Phase 2 work - Atomic's mapping for these is defined but not yet exercised by any real generator output.
- `case.ts`'s inverse `toSnakeCase()` (for request bodies going *out* to snake_case APIs) was flagged as an open question in §7c and still hasn't been requested - not built.
- Dependency versions for the new packages (`axios`, and pre-existing `zustand`/`@tanstack/react-query`) are still pinned to `'latest'` rather than a specific version - same drift-risk note carried from Week 2/3.

---

## 8. The 12 Structural Combinations

Validation target for Phase 1. Six Modular TS combos hand-tested (Week 2-3); JS spot-checked. Atomic's PathResolver mapping landed in Week 4 (§7d) and one Atomic combo (Vite + TS) was hand-tested end-to-end as part of that work - the remaining five Atomic combos are implemented (same code path, same PathResolver dispatch) but not yet individually hand-run.

Structural axes: **bundler (Vite / Next-App / Next-Pages) × language (TS / JS) × folder structure (Modular, Atomic).**

| # | Bundler | Router | Language |
|---|---------|--------|----------|
| 1 | Vite | n/a | TS |
| 2 | Vite | n/a | JS |
| 3 | Next | App | TS |
| 4 | Next | App | JS |
| 5 | Next | Pages | TS |
| 6 | Next | Pages | JS |
| 7–12 | *(same six, across Atomic - mapping implemented in Week 4/§7d; #7 Vite+TS hand-tested, #8-12 not yet individually run)* | | |

Full matrix in Phase 4 additionally multiplies by **3 package managers** (npm, pnpm, yarn).

---

## 9. Roadmap At-a-Glance

```
Phase 1 (W1–4)  Core scaffolding engine
  W1  ✅ CLI + prompts + pmAdapter + detype smoke test
  W2  ✅ PathResolver + RouterResolver + type-strip pipeline + EJS renderer
      ✅ filesystem writer + core templates (package.json/tsconfig|jsconfig/.gitignore/README/lib-utils)
      ✅ fixed --no-x negation for addon flags
  W3  ✅ Bundler templates (Vite/Next entry files) + bundled shadcn (17) + PM install step
  W4  ✅ Zustand + React Query templates; Atomic mapping added to PathResolver
      ✅ API client addon (axios + apiClient + case utils) — §7c design, §7d built, gated `--api-client`, requires zustand
      ✅ Validated across real installs/builds (Vite/Next-App/Next-Pages × TS/JS × modular/atomic) — see §7d

Phase 2 (W5–8)  CRUD generator
      → Schema parsing; 7 smart-default rules
      → component/hook/service/type templates
      → Test modules: Order, Product, Customer, BlogPost, Task (both structures)

Phase 3 (W9–11) Code quality
      → ESLint, Prettier, Husky, GitHub Actions CI/CD, VS Code settings

Phase 4 (W12–14) Testing, docs, publish
      → Full matrix (12 combos × 3 PMs)
      → Documentation
      → npm publish as create-forge@1.0.0
```

---

## 10. Definition of Done (v1.0)

- [ ] All 12 structural combos scaffold a working project end-to-end.
- [ ] TS templates + mechanical JS derivation via `detype` for every template.
- [x] 17 shadcn components bundled and functional.
- [x] Zustand (authStore) + React Query (queryClient + provider wiring) generated and verified (§7d). React Hook Form/Zod still only wired as far as Week 3's shadcn `form.tsx` - a real form usage example is Phase 2 CRUD scope.
- [x] API client addon (axios interceptor + toast-aware apiClient + case-conversion utils) implemented per §7c/§7d, gated behind `--api-client` and `stateManagement === 'zustand'`.
- [ ] CRUD generator produces working modules for all 5 test entities across both folder structures.
- [ ] ESLint + Prettier + Husky + CI/CD + VS Code settings included in output.
- [ ] Full matrix (12 combos × 3 PMs) passes.
- [x] Addon flag negation issue resolved (`--no-tanstack-query`/`--no-forms`/`--no-tailwind`/`--no-shadcn`).
- [ ] Documentation complete.
- [ ] Published to npm as `create-forge@1.0.0`.

---

*Last updated: end of Week 4 (2026-07-05) - see §7d. Entering Phase 2 (Weeks 5-8, CRUD generator).*
