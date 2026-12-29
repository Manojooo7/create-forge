# create-forge — Master Project Plan

**Project:** `create-forge`
**Goal:** Ship a polished, opinionated, production-grade CLI scaffolding tool for React/Next.js projects to npm as `create-forge@1.0.0`.
**Developer:** Manoj (sole developer — planning, architecture, implementation)
**Predecessor:** Prototyped earlier as `create-stackit`; superseded by the more structured `create-forge` architecture.
**Timeline:** 14 weeks, 4 phases.
**Status:** Week 1 complete & verified. Week 2 (PathResolver + RouterResolver + type-strip pipeline + EJS renderer + filesystem writer + core templates) complete & verified as of 2026-07-02 - see §7a. Week 3 (Vite/Next entry templates + bundled shadcn (17) + PM install step) complete & verified as of 2026-07-04 - see §7b. Week 4 (Zustand + React Query templates; Atomic mapping; API client addon; validate all 12 combos) complete & verified as of 2026-07-05 - see §7d. Post-Week-4 hardening (Recommended/Custom setup flow, shared zod validation helpers, prompt test coverage) complete as of 2026-07-08 - see §7e. CRUD generator design locked 2026-07-12 - see §7f. Field-definition sourcing (shared field blocks + Zod-schema-first mode), endpoint resolution (inferred from `plural` + `basePath` override), and the edit-form dirty-state guard added to the CRUD design 2026-07-14 - see §7f. Engineering conventions doc (`CONTRIBUTING.md` - commands, data flow, git workflow, caching strategy, naming, code splitting) design locked 2026-07-14 - see §7g. CRUD generator Phase 2 Pass 1 (field-inference engine + Product proof entity, real Vite/Next builds verified) complete 2026-07-15 - see §7h. Phase 2 Pass 2 (interactive entity/field prompts, gated on the 4 required addons, verified via a real scripted interactive run) complete 2026-07-27 - see §7i. Phase 2 Pass 3 (`add:crud <entity>` post-scaffold command, reusing `writeCrudEntity()` via a shared `.create-forge.json` manifest read) complete 2026-07-27 - see §7j. Data Table UI overhaul, Vite routing, card grid list view, and fallback/mock data complete 2026-08-12 - see §7k. Next up: remaining CRUD test modules (Customer/BlogPost/Task) through both entry points, Atomic structure, and cursor pagination.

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
| **CRUD table UI** | shadcn `table.tsx` + `@tanstack/react-table`, full "Data Table" reference pattern (sorting, column visibility, row selection, row actions, manual pagination) | New dependency, added only when a generated CRUD entity uses `listView: 'table'` — see §7f, §7k |
| **CRUD schema format** | Minimal + inferred | Field spec is `{ name, type }` (+ optional `overrides`); behavior (searchable/filterable/sortable/required/rendering) inferred by the 7 field-inference rules in §5.4, not hand-specified per field |
| **CRUD field sourcing** | Inline, shared block, or Zod-first | Fields can be typed inline (default), reused across entities via a shared exported field-block array, or (`add:crud`-only) derived from a user-owned Zod schema via `schemaSource: 'external'` — see §7f |
| **CRUD endpoint resolution** | Inferred from `plural`, overridable | Default REST paths (`GET /{plural}`, `GET /{plural}/:id`, etc.) are derived from the entity's `plural`; an entity-level `basePath` overrides this when the backend doesn't follow the convention — see §7f |
| **Engineering conventions doc** | `CONTRIBUTING.md`, scaffolded once | Root-level, generated once (not regenerated by `add:crud`); covers commands, data flow, git branching/commits/PR/rebase policy, config-gated caching strategy, naming conventions, code-splitting/reusability guidance — see §7g |

### Locked shadcn components (17 original + 1 added in §7k)
`button`, `input`, `table`, `dialog`, `alert-dialog`, `select`, `checkbox`, `textarea`, `label`, `radio-group`, `form`, `dropdown-menu`, `card`, `sonner`, `sheet`, `calendar`, `popover` — plus `alert` (added 2026-08-12, §7k, for the CRUD fallback-data/sorting-caveat banners).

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
Full design locked 2026-07-12 — see §7f for the complete write-up. Summary:
- **Dual invocation**: scaffold-time (entity/field prompts alongside the existing addon questions, generated as part of the initial `generateProject()`) **and** a new post-scaffold `create-forge add:crud <entity>` command that adds a module to an already-scaffolded project.
- **Minimal + inferred schema** — fields are just `{ name, type }` (+ optional per-field `overrides`); behavior (searchable/filterable/sortable/required/rendering) comes from the **7 field-inference rules** (finalized in §7f), not hand-specified per field.
- **New dependency**: `@tanstack/react-table`, gated behind CRUD entities that use `listView: 'table'` (same gating pattern as `axios`/`--api-client`).
- **New manifest file**: `.create-forge.json`, written at scaffold time, so `add:crud` can rebuild the render context without re-asking every scaffold-time question.
- Every generated file routes through the **existing** PathResolver logical types (`validation`, `types`, `service`, `hook`, `columns`, `filters`, `component`, `store`) — Modular/Atomic placement falls out for free, no new placement logic needed.
- **Test modules:** Order, Product, Customer, BlogPost, Task — across **both** folder structures, covering relation fields (Order→Customer), enum/status, boolean, date, and at least one cursor-paginated entity alongside the offset default.
- **Engineering conventions doc** — a new scaffolded-once `CONTRIBUTING.md` (design locked, see §7g) covering commands, data flow, git workflow, config-gated caching strategy, naming conventions, and code-splitting/reusability guidance.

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
The 7 CRUD field-inference rules reduce the user's burden while staying overridable. A field is authored as just `{ name, type }`; every behavior below is inferred from its name/type pattern unless explicitly overridden. **Locked 2026-07-12** (see §7f):

1. `name` / `title` / `label` (string) → `searchable: true`, `required: true`, `showInTable: true`; becomes the entity's default `displayField` (card title, relation display value) unless another field is designated.
2. Field named `email` → `searchable: true`; Zod validator uses `.email()`.
3. Field named `status`, or `type: 'enum'` → `filterable: true`, rendered as a select, `showInTable: true`.
4. Field ending in `At`, or `type: 'date'` → `sortable: true`, `showInTable: true`; `createdAt`/`updatedAt` specifically are read-only and excluded from create/edit forms.
5. `type: 'relation'` (e.g. `supplierId`) → rendered as an async searchable select sourced from the related entity's list endpoint; table shows the related `displayField`, not the raw id; never `searchable` itself.
6. `type: 'boolean'` → rendered as a checkbox; `filterable: true` (tri-state: all/true/false); never `searchable`.
7. `description` / `notes` / `content` (string) → rendered as a textarea; `showInCard: true`; excluded from `showInTable` by default (too long for a cell) unless overridden.

Any inferred property can be corrected per-field via an `overrides` bag on the entity config, without losing inference for every other field.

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
- **`src/core/routerResolver.js`** — `resolveRoutePath()` / `resolveShellPath()` / `hasRouter()`. At Week 2, Vite returned `null` (no router) unconditionally; Next resolves `app/<route>/page` vs `pages/<route>` (and root `app/page` / `pages/index`), plus shell files `app/layout` / `pages/_app`. Deliberately independent of `PathResolver` per the locked architecture principle (router placement ≠ folder structure). **Superseded by §7k**: Vite now gets `react-router-dom` (and a route per entity) whenever the project has at least one CRUD entity — the Week 2 "Vite has no router" statement is historical, not current behavior.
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

## 7e. Post-Week-4 hardening — Recommended/Custom setup flow, validation helpers (2026-07-07 to 2026-07-08)

Small follow-on commits after §7d, before starting Phase 2 proper.

### Recommended/Custom setup flow (2026-07-07)
- **`src/prompt.js`** — new `RECOMMENDED_DEFAULTS` map (keyed by bundler: `next`/`vite`) bundling `language: 'typescript'`, `stateManagement: 'zustand'`, `apiClient: true`, `tanstackQuery: true`, `forms: true`, `tailwind: true` (+ `router: 'app'` for Next). Right after the bundler question, a new `Setup type: Recommended / Custom` prompt (or `flags.recommended`) decides whether the rest of the question cascade is skipped in favor of these defaults. **Folder structure and shadcn deliberately stay live prompts in both modes** — not part of the bundle. Every downstream question follows the same three-way pattern: explicit flag wins > recommended default (if `config.recommended`) > live prompt. The existing apiClient→zustand and shadcn→tailwind cascades still apply on top of recommended mode.
- **`src/cli.js`** — `--recommended`/`--no-recommended` flags; config summary now prints a `Setup Type: Recommended|Custom` line.
- Package manager under "recommended" mode defaults straight to `detectPM()` (no live PM prompt either).

### Toaster styling (2026-07-07)
- **`templates/next/app/layout.tsx.ejs`**, **`templates/vite/App.tsx.ejs`** — mounted `<Toaster />` now passes `richColors` + `position="top-right"` instead of defaults.

### Readme documentation (2026-07-07)
- Documented the Recommended/Custom flow in `Readme`; removed the stale "Known Issues" note about `--react-query` lacking a negation flag (it's been `--tanstack-query` / `--no-tanstack-query` since §7a — the note just never got deleted).

### Shared zod validation helpers (2026-07-08)
- **`templates/core/lib/validation.ts.ejs`** (new) — `emailSchema`/`passwordSchema` zod primitives + a usage comment for wiring `zodResolver` into `react-hook-form`. Closes a real gap: toggling the `forms` addon previously only added `react-hook-form`/`zod`/`@hookform/resolvers` as dependencies with no actual generated file to use them.
- **`src/core/pathResolver.js`** — new `FIXED_MAP` entry `'lib-validation'` → `lib/validation`. Explicitly **not** the same thing as the pre-existing per-feature `validation` logical type (structure-dependent, reserved for Phase 2 CRUD per-feature schemas) — same name collision risk called out in the code comment so it doesn't get merged into one path by accident later.
- **`src/core/generate.js`** — writes `src/lib/validation.ts` (or derived `.js`) whenever `config.forms` is on, same fixed-location pattern as `lib/utils.ts`/`lib/case.ts`.

### Test coverage for the recommended/custom flow (2026-07-08)
- **`test/prompt.test.js`** (new, 149 lines) — drives `getConfig()` entirely through a fully-populated `flags` object (same shape as a non-interactive CLI call) so it never touches live `select()`/`confirm()` prompts. Covers: Next and Vite recommended bundles, explicit flags overriding recommended defaults, the `apiClient`→`zustand` and `shadcn`→`tailwind` cascades still holding under recommended mode, and a custom-mode regression check against pre-existing flag-driven behavior.

### Known gaps / carried forward
- `case.ts`'s inverse `toSnakeCase()` still not built (unchanged from §7c/§7d).
- Recommended-mode bundle values are hardcoded per-bundler in `prompt.js` rather than derived from anywhere else — fine at this scale, worth revisiting if a third bundler is ever added.

---

## 7f. CRUD Generator — Design (Locked 2026-07-12)

Design discussion happened first in the scaffolded output project (`next-client-project/plan.md`), then reconciled against this file's locked architecture/philosophy before being finalized here. Three points changed from that first draft, each because it conflicted with an existing lock: `plop`+`tsx` as a new per-project runtime dependency was dropped in favor of reusing the existing EJS/`detype`/PathResolver pipeline (curated deps, §2); a fully-explicit per-field config (`showInTable`, `sortable`, etc. spelled out by hand) was dropped in favor of the minimal+inferred format (§5.4, "smart defaults over configuration explosion"); and file placement was rerouted through PathResolver's existing logical types instead of a flat `src/features/<entity>/` folder invented independently of Modular/Atomic. `@tanstack/react-table` was confirmed as a genuinely new, intentional dependency addition (not silently folded in) — see §2.

### Invocation — both scaffold-time and post-scaffold
- **Scaffold-time**: entity/field prompts run alongside the existing addon questions in `src/prompt.js` (own question, independent of Recommended/Custom — CRUD entities are inherently project-specific, so they're asked in both modes). Generated as part of the initial `generateProject()` call, through the same PathResolver/EJS/`detype` pipeline as every other template.
- **Post-scaffold**: new Commander subcommand `create-forge add:crud <entity>`, run from inside an already-scaffolded project directory. Reads the new `.create-forge.json` manifest (below) to rebuild the render context without re-asking bundler/language/folder-structure/etc., then asks only the entity/field questions, and calls the **same** underlying `generateCrudEntity()` function the scaffold-time path uses — one core implementation, two entry points (same "single-source" principle already used for the TS/JS `detype` pipeline, §5.1).

### New manifest file: `.create-forge.json`
Written at the end of `generateProject()`, capturing the fully-resolved config (bundler, router, language, folderStructure, stateManagement, tanstackQuery, forms, tailwind, shadcn, apiClient, packageManager, packageName). Purely a create-forge bookkeeping file — has zero effect on the generated app itself. This is what makes `add:crud` possible without re-deriving config from heuristics (e.g. guessing folder structure by scanning directories), which would be fragile.

### Entity schema format (minimal + inferred)
```ts
// as authored by the user (interactively or via a config file)
const productEntity = {
  name: 'product',
  plural: 'products',
  pagination: 'offset',        // 'offset' | 'cursor', default 'offset' — see below
  listView: 'table',           // 'table' | 'card' — 'both' (toggleable) was in the original draft but was never implemented and was dropped from the prompt/schema, see §7k
  fields: [
    { name: 'name', type: 'string' },
    { name: 'description', type: 'string' },
    { name: 'price', type: 'number' },
    { name: 'status', type: 'enum', values: ['draft', 'published'] },
    { name: 'isActive', type: 'boolean' },
    { name: 'supplierId', type: 'relation', relatedEntity: 'supplier' },
    { name: 'createdAt', type: 'date' },
  ],
  overrides: {
    description: { showInTable: false },   // only needed when a rule's default is wrong for this field
  },
};
```
Six field `type`s only: `string | number | boolean | date | enum | relation` — deliberately not `email`/`url`/`textarea` as distinct types (as originally drafted). Those are **inferred renderings** of `type: 'string'` based on the field's *name* (rule 2 and rule 7 in §5.4), keeping the type enum small per the curated-over-combinatorial principle (§5.5). Note: this per-field `type` is a distinct concept from PathResolver's `logicalType` (`component`/`hook`/`service`/etc.) — same naming-collision risk already called out for `lib-validation` vs the per-feature `validation` logical type in §7e; worth the same "don't merge by accident" caution in code comments.

### Field definition sourcing — shared blocks & Zod-first schemas (locked 2026-07-14)
Typing `fields: [...]` inline per entity (as shown above) is the default, but not the only source. Two additive ways to avoid re-typing, layered on top of the minimal+inferred format without changing it — both came out of asking "who exists first, the entity or the Zod schema?" since the two directions have different ownership implications for the generated `validation` file:

1. **Shared field-block module** (v1.0, both entry points). A plain array of create-forge's own `{ name, type }` field specs, exported from a user file and imported/spread into one or more entities' `fields[]` — e.g. a reused `addressFields` block across `Customer` and `Order`. No new dependency, no format change: the same 7 inference rules (§5.4) run over the merged array exactly as if every field had been typed inline. This is **entity-first** — the entity's field list is still the source of truth, just assembled from more than one literal array.

2. **Zod-schema-first mode** (v1.0, **`add:crud`-only** — the referenced schema file has to already exist on disk, which rules out scaffold-time). New per-entity `schemaSource: 'generated' | 'external'`, defaulting to `'generated'` so nothing about current locked behavior changes unless a user opts in.
   - `'generated'` (default): unchanged from the rest of this section — user writes `fields[]`, create-forge owns and always-regenerates `validation.ts`.
   - `'external'`: entity supplies `schemaPath` + `schemaExport` pointing at a Zod object schema the user already owns (hand-written, or derived from their own backend). create-forge introspects `.shape` at `add:crud` time to derive the internal `fields[]` that feeds the same 7 inference rules for `columns`/`filters`/`component` rendering — but **does not generate `validation.ts`** for that entity, since the external file is the source of truth. Downstream `service`/`hook`/`component` templates import the type from the external file instead of a create-forge-generated one. Relation fields (`type: 'relation'`) are not derivable from Zod introspection — a `supplierId: z.string()` is indistinguishable from any other string field — so relations must still be declared via `overrides` even in `'external'` mode.

**Deferred, not v1.0:** parsing Prisma `schema.prisma`, OpenAPI/JSON Schema, or raw TS interfaces as field sources. Same bucket as Redux/MUI/bun (§2) — real value, but a new parsing dependency/maintenance surface each, out of scope for the initial CRUD generator.

### Pagination — per-entity, not global
`pagination: 'offset' | 'cursor'` on the entity config, default `'offset'`. Forks the generated `service`/`hook` logical-type output at codegen time:
- **offset** → service expects `{ data: T[], meta: { page, pageSize, total, totalPages } }`; hook generates `useEntityList({ page, pageSize, filters })` on `useQuery`.
- **cursor** → service expects `{ data: T[], meta: { nextCursor, hasMore } }`; hook generates `useEntityInfiniteList({ filters })` on `useInfiniteQuery`, `getNextPageParam` reading `meta.nextCursor`.

Both shapes share a `ListResponse<T>` union type so the two branches stay type-safe without duplicated logic. At least one of the five test modules (BlogPost, as an infinite-scroll-style feed) should exercise the cursor branch; the rest default to offset.

### Endpoint resolution — inferred from `plural`, overridable via `basePath` (locked 2026-07-14)
Base URL was already solved (axios.ts, §7c — env-var driven per bundler), but the *resource path* per entity wasn't. Locked now:
- **Default — inferred from `plural`**, standard REST convention, no extra config needed: list `GET /{plural}`, get `GET /{plural}/:id`, create `POST /{plural}`, update `PATCH /{plural}/:id`, remove `DELETE /{plural}/:id`.
- **Override — entity-level `basePath`**, for backends that don't follow that convention (versioned APIs, different casing, a path that doesn't match the plural at all):
  ```ts
  { name: 'product', plural: 'products', basePath: '/api/v2/inventory-items', ... }
  ```
- **Not solved yet:** nested/relational endpoints (e.g. `Order` scoped under `/customers/:customerId/orders` instead of a flat `/orders`) — relation *fields* (§5.4 rule 5) only govern rendering (async select, display value), not REST nesting. Flagged under "Open items" below.

### Output per entity — routed through existing PathResolver logical types
No new placement logic — Modular vs Atomic resolution is already solved. Split into **always-regenerated** (pure function of the entity config — safe to overwrite on `add:crud` re-run) vs **scaffolded-once** (developer-owned after first generation):

| Logical type | Regenerated? | Purpose |
|---|---|---|
| `validation` | always* | Zod object + `z.infer` type, built from field types + inference rules |
| `types` | always | Any TS types not already covered by the Zod `z.infer` (e.g. list/filter param shapes) |
| `service` | always | list/get/create/update/remove calls via the generated `apiClient`, forked by `pagination` |
| `hook` | always | react-query hooks (`useEntityList`/`useEntityInfiniteList` + mutations) + query-key factory |
| `columns` | always | `@tanstack/react-table` column defs, built from `showInTable`/`sortable`/`filterable` |
| `filters` | always | list-toolbar filter/search config, built from `searchable`/`filterable` |
| `component` | once | list page (table and/or card, per `listView`), create/edit form, dialog wrapper (edit mode guards against no-op submits — see below) |
| `store` | once | optional per-feature Zustand store for list-page UI state (view-mode toggle, row selection) — **not** server data, that stays in react-query |

*Exception: entities with `schemaSource: 'external'` skip generating `validation` entirely — the user's own Zod file is the source of truth (see "Field definition sourcing" above).

Route placement (`app/<plural>/page.tsx` or `pages/<plural>.tsx`) goes through the existing RouterResolver, scaffolded once like other routes.

### Edit-form dirty-state guard (locked 2026-07-14)
The same generated form/dialog is used for both create and edit (per the `component` row above). For edit mode, opening the form pre-fills it from the existing record — if the user makes no changes and clicks save, that shouldn't fire an update call. Locked mechanism, zero new dependency:
- Uses React Hook Form's own `formState.isDirty` (already a locked dependency, §2) — no separate dirty-tracking state needed.
- The submit/update button is `disabled` whenever `!formState.isDirty` in edit mode (create mode has no "original values" to diff against, so it's never gated this way).
- The submit handler itself also short-circuits on `!isDirty` as a defense-in-depth guard, in case the disabled state is bypassed (e.g. a stale re-render or a submit triggered programmatically).

### New dependency: `@tanstack/react-table`
Added to `package.json` only when at least one generated entity uses `listView: 'table'` — same conditional-dependency pattern as `axios` behind `--api-client` (§7c). `DataTable` itself (sorting/pagination/column-visibility wrapper over shadcn's `table.tsx`) is a **fixed-location template** (`templates/core/components/DataTable.tsx.ejs`, written once per project via `FIXED_MAP`, not per entity) — individual entities only supply their `columns` output to it. Upgraded to the full shadcn "Data Table" reference pattern in §7k (row selection, row actions, column-visibility toggle, manual-pagination bar) — this paragraph's "sorting/pagination/column-visibility wrapper" description predates that pass.

### Test modules (Definition of Done, §10)
Order, Product, Customer, BlogPost, Task — generated across **both** Modular and Atomic — deliberately chosen to exercise every field-inference rule and both pagination branches: Order→Customer (relation), Product (enum `status`, number `price`), Customer (`email` inference), BlogPost (cursor pagination, `content` textarea), Task (`boolean` + `date` fields).

### Open items for implementation time
- Exact prompt UX for authoring fields interactively (one-at-a-time loop vs a single structured input) — not yet decided, revisit when `src/prompt.js` changes are actually written.
- Whether `add:crud` should refuse to run if `.create-forge.json` is missing (project predates this feature / manifest was deleted) or fall back to best-effort directory heuristics — leaning toward refuse-with-clear-error, not yet locked.
- Nested/relational REST endpoints (e.g. `Order` scoped under `/customers/:customerId/orders` rather than a flat `/orders`) — not solved by the `basePath` override, needs its own design pass.
- Whether `update` sends the full form payload or a partial payload built from `dirtyFields` only — the dirty-state guard (above) stops no-op submits but doesn't yet decide the payload shape for submits that do have changes.

---

## 7g. Engineering Conventions Guide — `CONTRIBUTING.md` (locked 2026-07-14)

A new scaffolded-once, root-level file, generated at the end of `generateProject()` alongside `README.md` (fixed-location, `FIXED_MAP` entry, plain Markdown — no `detype` pass needed, same treatment as `README.md.ejs`). **Not regenerated by `add:crud`** — same "scaffolded once, developer-owned after that" rule already used for `component`/`store` in §7f's output table, so a team's own edits to their conventions never get silently overwritten by a later CRUD module addition. Distinct in purpose from the existing `README.md.ejs` (§7a): README stays "what this project is and how to run it"; `CONTRIBUTING.md` is "how we work in it."

### Sections (single templated file, some parts config-gated)
1. **Commands** — dev/build/lint/test/format via the PM-correct syntax (same `pmadapter` source used for the install hint elsewhere), plus `create-forge add:crud <entity>` once CRUD is part of the project.
2. **Data flow** — documents the layering already locked for CRUD (§7f): component → hook (react-query) → service (`apiClient`/axios) → backend, with Zustand explicitly scoped to client/UI state only (mirrors the `store` row's "not server data" note in §7f's output table).
3. **Branching** — `feature/<slug>`, `fix/<slug>`, `chore/<slug>`, `hotfix/<slug>`; `main` protected.
4. **Commits** — Conventional Commits (`feat|fix|chore|refactor|docs|test|style|perf|ci|build(scope): subject`).
5. **PRs** — small/focused PRs; required-checks language references Phase 3's CI once that lands (ESLint/Prettier/Husky/GitHub Actions).
6. **Rebase vs. merge** — rebase your own feature branch onto `main` before opening/updating a PR; never force-push a branch others have pulled; squash-merge into `main` by default.
7. **Caching strategy** — config-gated by what's actually present in the generated project, not shown as dead boilerplate when absent:
   - React Query section only if `tanstackQuery`: `staleTime`/`gcTime` guidance, `invalidateQueries` vs `setQueryData`, the query-key factory convention already generated per-entity (§7f `hook` row).
   - Next.js fetch-cache/revalidate/ISR notes only if `bundler === 'next'` (App vs Pages Router differ here).
   - HTTP-cache-header guidance only if `apiClient`.
8. **Naming conventions** — component/hook/file naming, plus folder-structure-specific guidance pulled from whichever of Modular/Atomic (`folderStructure`) the project actually uses.
9. **Code splitting & reusability** — route-level splitting per bundler (Next automatic per-route vs. Vite manual `import()`), and a "don't abstract before the third repetition" note carried over from create-forge's own authoring philosophy (§5.5).

### Explicitly a starter, not gospel
The doc opens with a note that these are sensible opinionated defaults, fully editable — teams with existing conventions are expected to edit or replace it. This matters because, unlike CRUD's `validation`/`service`/etc., there is no "always regenerated" version of this file — once written, it's the team's.

### Open items for implementation time
- Whether the git/commit/PR conventions (branching pattern, commit format, rebase policy) should be configurable at scaffold time (e.g. a preset-choosing flag) or ship as a single fixed opinionated default — leaning toward a single fixed default for v1.0 (curated over combinatorial, §5.5), revisit if requested.
- Exact template location/filename convention (`templates/core/CONTRIBUTING.md.ejs` vs a `docs/` subfolder) — not yet decided.

---

## 7h. CRUD Generator — Phase 2, Pass 1 (Engine + Product proof entity) — Completed & Verified ✅ (2026-07-15)

First implementation pass on the CRUD generator locked in §7f: the generation **engine** (field inference → resolved entity → rendered files), proven end-to-end against one hardcoded entity (`product`: offset pagination, `listView: 'table'`, Modular structure, TypeScript). Interactive prompts, `add:crud`, Atomic/cursor/relation exercise, and the other 4 test modules are explicitly deferred to later passes (see "Known gaps" below).

### Implemented files
- **`src/core/fieldRules.js`** — `inferField()`/`resolveFields()`/`resolveDisplayField()`/`toLabel()`: the 7 field-inference rules from §5.4 as pure, independently-testable functions. Each field gets `zodExpr` and `defaultValueExpr` computed here (single source, not re-derived inside EJS templates).
- **`src/core/entityResolver.js`** — `resolveEntity()`: combines field inference with endpoint resolution (`plural` + `basePath` override, §7f), naming (`pascalName`/`camelName`), and derived field buckets (`formFields`/`tableFields`/`cardFields`/`searchableFields`/`filterableFields`).
- **`src/core/crudFiles.js`** — `writeCrudEntities()`/`writeCrudEntity()`: writes all 8 logical-type outputs per entity through the **existing** PathResolver logical types (no new placement logic), plus the fixed-location `DataTable` (written once regardless of entity count) and the route page (Next only, via RouterResolver). Throws a clear error if a CRUD entity is configured without `tanstackQuery`/`apiClient`/`forms`/`shadcn` all enabled - generated modules import from all four directly.
- **`templates/crud/*.ejs`** — `validation`, `types`, `service`, `hook` (offset branch exercised; cursor branch written per the locked §7f shapes but unexercised until a cursor test entity lands), `columns`, `filters`, `component/{Form,Dialog,ListPage}`, `store`, `route/page`.
- **`templates/core/components/DataTable.tsx.ejs`** — fixed-location `@tanstack/react-table` wrapper over the bundled shadcn `table.tsx`.
- **`src/core/pathResolver.js`** — new `FIXED_MAP` entry `'data-table'` → `components/DataTable`.
- **`src/core/packageJson.js`** — `@tanstack/react-table` added as a dependency, gated on any CRUD entity using `listView: 'table'` (same conditional pattern as `axios`).
- **`src/core/generate.js`** — wires `writeCrudEntities()` in; writes the `.create-forge.json` manifest (§7f) at the end of every scaffold, independent of whether CRUD entities are present.

### Bugs caught by the real build (not by unit tests or `tsc` in isolation)
- `z.boolean().default(false)` makes Zod's input and output types diverge, which broke `zodResolver`'s generic inference inside `useForm<T>` across every `FormField`. Fixed by dropping `.default()` from the schema and seeding the default in the generated form's `defaultValues` instead.
- An explicit `useForm<ProductFormValues>()` generic alongside `zodResolver(schema)` caused a `TFieldValues` mismatch on every `FormField`'s `control` prop. Fixed by letting `useForm` infer fully from the resolver (no explicit generic) - the standard pattern for RHF + zod.
- Enum fields defaulted to `''` in `defaultValues`, not assignable to the strict `"draft" | "published"` union. Fixed to default to the first declared enum value.

### Verified
- `npm test` - all 9 files pass (3 new: `fieldRules.test.js`, `entityResolver.test.js`, extended `generate.test.js` covering file placement, the addon guard, the manifest, and the dependency gate).
- `npm run lint` clean.
- Real scaffold + `npm install` + `tsc --noEmit` + `vite build` clean (Vite + TS + Modular + full addon stack).
- Real scaffold + `npm install` + `next build` clean (Next App Router + TS + Modular + full addon stack), `/products` statically generated.
- Dirty-state guard confirmed present in the rendered `ProductForm.tsx` (`formState.isDirty` gates the edit-mode submit button, per §7f).

### Known gaps / carried forward (explicitly out of scope this pass, by design)
- No interactive entity/field prompts yet - `crudEntities` is only reachable via direct config (test fixtures / programmatic `generateProject()` calls), not a live CLI flow.
- `add:crud` post-scaffold command not built; the manifest it will consume is written, but unread.
- Atomic structure, cursor pagination, relation/email fields, and the other 4 test modules (Order/Customer/BlogPost/Task) are implemented in the engine (same code path, same PathResolver dispatch) but not yet individually exercised end-to-end.
- Field-definition sourcing (§7f) and the `CONTRIBUTING.md` doc (§7g) remain unbuilt design-only items.

---

## 7i. CRUD Generator — Phase 2, Pass 2 (Interactive entity/field prompts) — Completed & Verified ✅ (2026-07-27)

Resolves the open UX question from §7f ("one-at-a-time loop vs a single structured input - not yet decided"): went with a **one-at-a-time loop**, matching `src/prompt.js`'s existing `select`/`confirm`/`input` style - `@inquirer/prompts` has no reasonable structured-blob widget for nested entity/field data, and a raw JSON `input()` would be error-prone and inconsistent with every other question in the file. Only the minimal+inferred fields are asked (entity `name`/`plural`/`pagination`/`listView`, field `name`/`type`/`values`/`relatedEntity`) - `overrides`/`basePath`/`displayField` stay inference-driven and programmatic-only, per §5.4.

### Implemented files
- **`src/prompt.js`** - new CRUD block inserted right before `return config`, after the shadcn→tailwind cascade, so it sees the fully-resolved `tanstackQuery`/`apiClient`/`forms`/`shadcn` (the four addons `crudFiles.js`'s `REQUIRED_ADDONS` guard hard-requires). Local (non-exported) helpers added in the same file: `promptCrudEntities()` (outer add-another loop, entity-name dedup), `promptCrudEntity()` (name/plural/pagination/listView, then fields), `promptCrudFields()` (do-while loop guaranteeing ≥1 field, field-name dedup), `promptCrudField()` (name/type, plus a conditional follow-up for `enum` values or a `relation`'s `relatedEntity`). Field/entity names validated against `^[a-z][a-zA-Z0-9]*$`.
- **Gating** - the CRUD question is asked last, using the same `undefined`-means-"ask live" convention as every other addon flag:
  - `flags.crud === false` → skip entirely, `config.crudEntities = []`, no prompt.
  - `flags.crud === true` and the 4 required addons aren't all enabled → throws immediately (`"--crud requires Tanstack Query, API client, React Hook Form, and shadcn/ui to all be enabled..."`), before any project directory is created - fails faster/clearer than letting `crudFiles.js`'s own guard catch it mid-generation.
  - `flags.crud === undefined` and not all 4 addons enabled → silently skipped (the user never asked for CRUD, so this isn't an error).
  - Otherwise → live `confirm('Add CRUD entities now?', default: false)`.
- **`src/cli.js`** - paired `--crud`/`--no-crud` flags; `printConfigSummary()` prints a `CRUD Entities` line (names + count) only when at least one entity was configured.
- **`test/prompt.test.js`** - 3 new flag-driven cases covering the branches that don't reach a live prompt: `--no-crud` skip, silent skip when ineligible, and the `--crud`-with-missing-addons fail-fast error. The interactive authoring loop itself isn't unit-tested under this file's existing flag-only convention (same limitation already documented at its header for the other addons) - verified manually instead (below).

### Verified
- `npm test` - all 9 files pass (3 new CRUD cases in `prompt.test.js`).
- `npm run lint` clean.
- **Real interactive run** (`node bin/index.js crud-demo --bundler vite --recommended`, shadcn accepted live): drove the full entity-authoring loop for a `product` entity with 2 fields end-to-end via a scripted stdin driver. Confirmed the config summary printed `CRUD Entities     product (1)`, scaffolding completed, `src/features/product/{validation.ts,types/product.types.ts,services/product.service.ts,hooks/useProduct.ts,columns.tsx,filters.tsx,components/{Form,Dialog,ListPage}.tsx}` were all written, and `.create-forge.json` recorded the entity exactly as typed.
- **Fail-fast gating**: `node bin/index.js crud-fail --no-recommended ... --no-api-client --no-tanstack-query --no-forms --no-tailwind --no-shadcn --crud` exits 1 with the addon-requirement error and creates no project directory at all.

### Known gaps / carried forward
- `add:crud` post-scaffold command still not built (unchanged from §7h) - the interactive flow above only runs at scaffold time; reading `.create-forge.json` to add entities to an already-scaffolded project is still open.
- Field-definition sourcing (shared field-block reuse, Zod-schema-first `schemaSource: 'external'`) remains unbuilt - still programmatic/`add:crud`-only per §7f, and `add:crud` doesn't exist yet.
- `overrides`, `basePath`, and explicit `displayField` remain programmatic-config-only - no interactive path to set them (deliberate, keeps the prompt surface small; can be added later without changing the engine).
- The other 4 test modules (Order/Customer/BlogPost/Task) still haven't been exercised through the interactive flow specifically (Product was, per "Verified" above) - only through direct config, per §7h.

---

## 7j. CRUD Generator — Phase 2, Pass 3 (`add:crud` post-scaffold command) — Completed & Verified ✅ (2026-07-27)

Implements the post-scaffold entry point locked in §7f: `create-forge add:crud <entity>`, run from inside an already-scaffolded project, reading `.create-forge.json` to rebuild the render context and calling the same `writeCrudEntity()` the scaffold-time batch writer uses. Locks two items §7f left open: **manifest-missing handling** is refuse-with-clear-error (not best-effort directory heuristics), and the **prompt UX** reuses §7i's one-at-a-time field loop verbatim, entered with the entity name pre-filled from the CLI argument instead of asked live.

### Implemented files
- **`src/core/manifest.js`** (new) — `buildManifest(config, context)`/`writeManifest(projectRoot, manifest)`/`readManifest(projectRoot)`, extracted from the inline block `generate.js` used to build/write `.create-forge.json`. `readManifest()` throws a clear error when the file is absent rather than guessing at project config from directory contents.
- **`src/core/crudPrompts.js`** (new) — `promptCrudEntities`/`promptCrudEntity`/`promptCrudFields`/`promptCrudField`/`validateIdentifier`/`NAME_PATTERN`, moved out of `src/prompt.js` verbatim so both entry points import the same functions ("one core implementation, two entry points" now applies to the prompt side too, matching the existing write-side reuse of `writeCrudEntity`). `promptCrudEntity()` gained a second, optional `{ presetName }` arg: when given, it's validated through the same `validateIdentifier` check the live prompt's `validate` uses and thrown as an `Error` immediately if invalid (bad format, or already present in the manifest) — no wasted round-trip through the whole field loop for a name that was never going to work.
- **`src/core/addCrud.js`** (new) — `addCrudEntity(projectRoot, entityName)`: reads the manifest, checks `crudFiles.js`'s `REQUIRED_ADDONS` against the manifest's booleans (throws before any prompt if any are missing — can't be fixed retroactively by `add:crud` in this pass, only by re-scaffolding), refuses if `entityName` already exists in `manifest.crudEntities` (via `promptCrudEntity`'s own duplicate check), prompts the single entity's fields, writes it through the unchanged `writeCrudEntity()`, writes `DataTable.tsx` (via the new `writeDataTable()` export, idempotent/pure-of-context so re-writing it later is harmless) when the entity needs a table, patches `package.json` to add `@tanstack/react-table` if the project never had a table-view CRUD entity before, and appends the entity to the manifest before persisting it.
- **`src/core/crudFiles.js`** — `REQUIRED_ADDONS` and a new `writeDataTable(projectRoot, context)` are now exported (the latter extracted out of `writeCrudEntities()`'s inline block, called from both the batch writer and `add:crud`).
- **`src/core/generate.js`** — manifest block replaced with `buildManifest`/`writeManifest` calls; output is byte-identical to before.
- **`src/prompt.js`** — drops the local CRUD-prompt helpers, imports `promptCrudEntities` from `crudPrompts.js` instead. The gating logic added in §7i is unchanged.
- **`src/cli.js`** — refactored from "parse, then run the scaffold body unconditionally" to Commander's idiomatic default-command shape: the root command gets its own `.action(async (projectName, options) => {...})` wrapping the unchanged scaffold body, `add:crud <entity>` is a sibling `.command()` with its own `.action()`, dispatched by Commander when the first positional argument matches the subcommand name; `program.parseAsync()` replaces `.parse()`. A shared `reportFatalError()` closure replaces the duplicated `ExitPromptError`/`process.exit` handling in both action callbacks. `add:crud`'s action prints a success line and, when `@tanstack/react-table` was newly added, an install-command hint (via `getInstallCommand()` off the manifest's `packageManager`).

### Verified
- `npm test` — all 11 files pass (2 new: `manifest.test.js`, `addCrud.test.js`, covering the non-interactive guard branches: missing manifest, missing required addon, duplicate entity name — none of which reach a live prompt).
- `npm run lint` clean.
- **Real interactive run**: scaffolded a Vite+TS project with all 4 required addons and zero CRUD entities, then drove `create-forge add:crud order` end-to-end via a scripted stdin driver (name pre-filled from the CLI arg, no live name prompt) — confirmed `src/features/order/{validation.ts,types/order.types.ts,services/order.service.ts,hooks/useOrder.ts,columns.tsx,filters.tsx,components/{Form,Dialog,ListPage}.tsx}` were written, `.create-forge.json` gained the entity, `src/components/DataTable.tsx` was written (project had none before), and `package.json` gained `@tanstack/react-table: ^8.0.0` with the install-hint printed.
- **Duplicate-entity guard**: re-running `add:crud order` in the same project failed immediately with the "already used" error, before any prompt, and touched no files.
- **Missing-manifest guard**: running `add:crud order` in a directory with no `.create-forge.json` failed immediately with the clear refuse-to-guess error.
- **Command-wiring regression check**: the default scaffold flow (`create-forge <name> --bundler ... --no-crud`) still works unchanged after the `cli.js` `.action()`-based refactor — printed the same config summary, scaffolded correctly, ran the PM install step.

### Known gaps / carried forward
- Field-definition sourcing (shared field-block reuse, Zod-schema-first `schemaSource: 'external'`) — §7f locked `'external'` as **`add:crud`-only**, and `add:crud` now exists, but this pass didn't implement schema introspection; still unbuilt.
- No way to retroactively enable a missing required addon via `add:crud` — a project scaffolded without e.g. shadcn must be re-scaffolded to become CRUD-eligible.
- The other 4 test modules (Order was exercised above; Customer/BlogPost/Task) still haven't been run through `add:crud` specifically, nor has the cursor-pagination branch or Atomic structure.
- `overrides`/`basePath`/explicit `displayField` remain programmatic-config-only (unchanged from §7i) — no interactive path in either entry point yet.

---

## 7k. CRUD Generator — Data Table UI overhaul, Vite routing, card grid, fallback data — Completed & Verified ✅ (2026-08-12)

Four rounds of follow-on work after §7j, all landed in a single commit (`5b5e760`, "Modify data tbale ui and fix list and card view"). Not previously written up here — this section closes that gap.

### Round 1 — shadcn "Data Table" reference pattern + Vite routing
- **`templates/core/components/DataTable.tsx.ejs`** rewritten to the full shadcn Data Table pattern: row selection (`enableRowSelection`, `getRowId: (row) => row.id`), a `toolbar` prop slot, composed `DataTableViewOptions` (column-visibility toggle) and `DataTablePagination` (rows-per-page, page X of Y, first/prev/next/last, selected-count) — new fixed-location templates `data-table-column-header.tsx.ejs`, `data-table-pagination.tsx.ejs`, `data-table-view-options.tsx.ejs`, all new `pathResolver.js` `FIXED_MAP` entries. Switched to `manualPagination: true` — the previous embedded `getPaginationRowModel()` was silently truncating rows (client page size 10 vs server-paginated 20-row batches), a real bug, not just a UI gap.
- **`templates/crud/columns.tsx.ejs`** — prepended a `select` checkbox column, appended an `actions` column rendering the new **`templates/crud/component/RowActions.tsx.ejs`** (per-row Edit/Delete dropdown; Edit opens a controlled `Dialog` to avoid Radix dropdown/dialog nesting conflicts, Delete opens an `AlertDialog` calling the generated `useRemoveX()`).
- **Vite gained a router.** `src/core/routerResolver.js`'s `hasRouter(bundler, hasCrudEntities)` now returns `true` for Vite when the project has ≥1 CRUD entity (was always `false`); `resolveRoutePath()` returns a real route path for Vite in that case. `react-router-dom` added to `package.json` when gated on. `templates/vite/App.tsx.ejs` rewritten to wrap in `BrowserRouter`/`Routes`/`Route` per entity with nav `Link`s when `hasRouter`. Confirmed via `AskUserQuestion` before implementing (user picked "Add react-router-dom"). Next.js App/Pages Router entries also got nav links via `crudNavEntities`.
- Fixed in passing: `addCrud.js` computed `hasRouter` from the manifest's *existing* `crudEntities` before appending the entity being added, so the very first `add:crud` on a router-less Vite project skipped writing its own route file — fixed by including the new entity in the context build.

### Round 2 — VS Code `.ejs` tooling (not shipped to generated projects)
- **`.vscode/settings.json`** + **`.vscode/extensions.json`** (both gitignored, dev-only, editing *this* repo's own `.ejs` templates — not part of `templates/` output): `files.associations` maps `*.tsx.ejs`→`typescriptreact` etc., overriding the `digitalbrainstem.javascript-ejs-support` extension's own `*.ejs`→`html` default that was producing false-positive diagnostics on JSX content; that extension is flagged as `unwantedRecommendations`.

### Round 3 — Card grid list view + fallback/mock data
- `entity.listView === 'card'` was previously a no-op (only gated whether `@tanstack/react-table` got installed at all — `ListPage.tsx.ejs` always rendered `DataTable` regardless). Fixed: new **`templates/crud/component/CardGrid.tsx.ejs`** (responsive grid of shadcn `Card`s, reusing the same `RowActions` component as the table), and `ListPage.tsx.ejs` now branches on `entity.listView`. `crudFiles.js` writes `columns.tsx`/`CardGrid.tsx.ejs` mutually exclusively based on `listView`.
- **New `src/core/mockData.js`**: `resolveMockRows(resolvedFields, explicitMockData, count = 6)` — curated rows for entities that supply them (the 4 presets), generic field-type-driven synthesis otherwise. Attached as `entity.mockRows` in `entityResolver.js`, written unconditionally per entity via new `templates/crud/mock.ts.ejs` (`mock` logical type added to `pathResolver.js`).
- **`src/core/crudPrompts.js`** — each of the 4 `CRUD_PRESETS` (Task/Customer/Product/Order) now carries 5 curated `mockData` rows.
- **`templates/crud/component/ListPage.tsx.ejs`** — `usingFallback = !data` (true while loading or on error, false the instant any real response arrives, even an empty list); `rows = data?.data ?? mockData`. Renders a **destructive `Alert` banner** naming the real endpoint and instructing the developer to wire it up and delete the mock file/usage — decided via explicit user direction after an initial multiple-choice question was rejected in favor of free-text guidance ("banner... clear instruction... otherwise it will create a mess").
- New **`templates/shadcn/alert.tsx.ejs`** (18th bundled shadcn component — §2's "17 components" count is now stale by one, see Known gaps below).

### Round 4 — Targeted fixes from the post-Round-3 known-issues list
1. **Date field type bug fixed at the root** (`src/core/fieldRules.js`, `case 'date':`): was `zodExpr: 'z.coerce.date()'`, inferring a `Date`-typed field — but a native `<input type="date">` and a real JSON API both hand back/expect a `string`, so this broke `tsc` in `Form.tsx.ejs` for any entity with a writable date field (including the Task preset's `dueDate`). Now `zodExpr: 'z.string().min(1)'` (`.optional()` for `createdAt`/`updatedAt`-style read-only fields). This also let a Round-3 workaround (`serializeMockRows()` wrapping mock date values in `new Date(...)`) be reverted — `mock.ts.ejs` is back to plain `JSON.stringify(entity.mockRows, null, 2)`.
2. **`'Both (toggleable)'` removed** from `crudPrompts.js`'s `listView` select — it gated nothing (see Round 3's opening note) and was never implemented; only `'table'`/`'card'` remain in the prompt, schema comment, and every `'table' | 'both'` dependency-gating check (now just `=== 'table'`).
3. **Client-side-sorting caveat banner** — `ListPage.tsx.ejs` renders a second, permanent (not fallback-gated) `Alert` whenever the entity has ≥1 sortable table column, noting that `@tanstack/react-table` sorting here only reorders the already-fetched page, not the full server dataset.
4. **Deferred, no action taken**: `add:crud`'s inability to auto-wire a brand-new Vite `App.tsx` router import when bootstrapping CRUD on a project with zero prior entities (the router-instructions-printed-to-console workaround from Round 1 still stands) — explicitly held pending user feedback.

### Verified
- `npm run lint` clean; `node --test` full suite (11 files) green throughout all four rounds.
- Real Vite project generated (Task preset with `dueDate`/`createdAt` date fields + curated mock data, plus a card-view custom entity) → `npm install`, `tsc --noEmit` (clean, including the date-field fix), `vite build` clean.
- Real Next App Router project generated and built clean (Round 1's table/routing changes).
- Manually inspected generated `ListPage.tsx` output for both the fallback banner and the sorting-caveat banner rendering correctly.

### Known gaps / carried forward
- **§2's "Locked shadcn components (17)" list is now stale** — `alert` is an 18th bundled component (Round 3) not added to that list. Cosmetic doc gap, not a behavior gap.
- `add:crud`'s Vite router auto-wiring limitation (Round 4, item 4) — open, deliberately deferred pending user feedback, not tracked as a bug.
- No unit tests specifically assert the new `zodExpr: 'z.string().min(1)'` date behavior or the `'both'` option's removal — covered so far only by full generation + `tsc`/`vite build` checks and the fact that no existing test asserted the old behavior either. Minor coverage gap if strict regression protection is wanted later.
- Customer/BlogPost/Task test modules (carried forward since §7h) still haven't been exercised through the interactive flow or `add:crud`, and cursor pagination + Atomic structure still haven't been run through the card-grid/mock-data/table-UI paths added in this section specifically.

---

## 7l. CRUD Template Overrides + Generic Hooks/Services — Design (Locked 2026-09-06)

**Not yet implemented** — design locked here first, per this project's own working method (§6, "lock decisions before implementation"). Implementation starts from part A below once work resumes.

### Motivation
§7f/§7h's CRUD output is fully generated per entity: `service.ts`/`hook.ts`/`Form.tsx`/`columns.tsx`/etc. are all EJS templates that bake per-field loops into static per-entity source at generation time. A user who wants their own component/hook/service style today has to either hand-edit generated output after the fact (loses "always-regenerated" safety on the always-regenerated logical types, §7f's output table) or fork create-forge itself. This section locks a way to let a user supply their own version of these files, on a per-project basis, without editing create-forge's own template tree.

### Part A — Generic hook/service factories (changes the *default* output, not just an override path)
`hook.ts.ejs`/`service.ts.ejs` are the two logical types that need almost no per-field looping - just entity naming, an endpoint/query-key, and a binary fork on `pagination`. That means they don't need per-entity codegen at all; a generic, project-level factory (parametrized by TypeScript generics + a runtime config object) covers every entity.
- Four new **fixed-location** files (written once per project, same pattern as `DataTable.tsx`, §7f/§7h): `src/lib/crud/createOffsetCrudService.ts`, `createCursorCrudService.ts`, `createOffsetCrudHooks.ts`, `createCursorCrudHooks.ts`. Each only written if at least one configured entity actually uses that pagination mode (mirrors `writeCrudEntities()`'s existing `needsDataTable` gating - no dead unused-generic-file noise in a project that's all-offset or all-cursor).
- `templates/crud/service.ts.ejs` / `hook.ts.ejs` shrink to a few lines of glue: `export const taskService = createOffsetCrudService<Task, TaskCreateInput, TaskUpdateInput>({ basePath: '/tasks' })`, and hooks destructure `useList`/`useGet`/`useCreate`/`useUpdate`/`useRemove` out of the factory call into the entity-named exports every other generated file already imports (`useTaskList`, `useCreateTask`, ...) - **no downstream template changes needed**, the public import surface is unchanged, only what's behind it.
- New `pathResolver.js` `FIXED_MAP` entries for the four factory files; `crudFiles.js` writes them alongside `writeDataTable()`.

### Part B — Per-entity field-metadata export (new, always-regenerated)
New `templates/crud/fields.ts.ejs` → `src/features/<entity>/fields.ts`, serializing `entity.resolvedFields` (name/label/type/rendering/required/sortable/filterable/showInTable/showInCard/values/relatedEntity - the same data `resolveFields()` already computes, just written to disk instead of staying EJS-context-only) as a typed array, same `JSON.stringify` pattern already used by `mock.ts.ejs`. New `field-meta` PathResolver logical type (`features/<feature>/fields` modular, `fields/<feature>` atomic).
This file's only purpose is to make Part C possible for components: a plain, non-templated override of `Form.tsx`/`columns.tsx`/`CardGrid.tsx` has no per-field loop of its own, so it needs the field list handed to it as runtime data instead. **The *default* `Form.tsx.ejs`/`columns.tsx.ejs`/`CardGrid.tsx.ejs` templates are unchanged by this section** - they keep generating hardcoded per-field JSX exactly as today; `fields.ts` is additive, zero regression risk to already-verified output.

### Part C — Override resolution: plain file first, `.ejs` optional
For every overridable relative path (the per-entity glue - `validation.ts`, `types.ts`, `service.ts`, `hook.ts`, `fields.ts`, `columns.tsx`, `mock.ts`, `filters.tsx`, `component/{Form,Dialog,RowActions,CardGrid,ListPage}.tsx`, `store.ts`, `route/page.tsx` - plus the 4 Part-A factory files), resolution checks, in order:
1. `<projectRoot>/.create-forge/templates/crud/<relativePath>` (**plain** `.ts`/`.tsx`, e.g. `component/Form.tsx`) - used byte-for-byte, no EJS rendering pass at all (still passed through `deriveForLanguage`/`detype` for JS-language projects, same as everything else).
2. `<projectRoot>/.create-forge/templates/crud/<relativePath>.ejs` - EJS-rendered with the full `entity`/`context` render context, for anyone who *does* want per-field interpolation (e.g. a customized but still per-entity-generated component).
3. create-forge's own built-in `.ejs` (unchanged fallback).

This directly answers "why force EJS" (session discussion, 2026-09-06): EJS was only ever a property of the *built-in* templates choosing to hardcode field loops into generated source; a plain override just has to be a normal, generic, prop/data-driven component (reading `fields.ts` from Part B for the components that need per-field UI) - which is exactly what a React/TS developer would write unprompted, no templating knowledge required.
- New `src/core/templateOverrides.js`: the resolver above, plus a **typo/unrecognized-file guard** - diffs the override directory's actual contents (checking both the plain and `.ejs` form of every known path) against the known-paths list, and prints one warning per generation run naming anything that matches neither form of any known path (catches e.g. `Forms.tsx` silently never being picked up).
- `templateWriter.js` gets a sibling to `writeRenderedFile()` that skips the EJS pass when the resolved file is plain; `crudFiles.js`'s write calls route through the resolver instead of hardcoded `path.join(CRUD_TEMPLATES_DIR, ...)`.

### Part D — Manifest linkage
`manifest.js`'s `buildManifest()` adds `crudTemplatesDir: '.create-forge/templates/crud'` - a fixed default, written for every project regardless of whether it's used (harmless if the directory never exists). `contextBuilder.js` threads the same default into `context.crudTemplatesDir` for scaffold-time generation, before the manifest itself has been written. `add:crud` reads the value from the manifest, so both entry points always agree on where to look without re-deriving the convention. Not user-configurable in v1 - one sane default, no new prompt/flag surface for something with only one reasonable value.

### Part E — `eject:crud [name]` command
Copies built-in template file(s) *out of create-forge and into the user's project*, at `.create-forge/templates/crud/...`, mirroring the exact relative-path/subfolder layout of `templates/crud/` in this repo - so the user has a real, guaranteed-correct starting point to edit instead of writing an override from a blank file, and doesn't have to reverse-engineer available EJS variables (`entity.*`, `importPath()`, etc.) by reading create-forge's own source.
- **No name** (`create-forge eject:crud`) - ejects *every* overridable template: all the per-entity ones listed in Part C, plus the 4 Part-A factory files.
- **With a name** (`create-forge eject:crud component/Form`) - ejects just that one file, e.g. to `.create-forge/templates/crud/component/Form.tsx.ejs`.
- Every ejected copy lands as `.ejs` (the only form create-forge has internally - the built-in *is* templated), with a prepended header comment documenting that file's available render context and, where relevant, the export/props contract other templates expect from it (e.g. what `ListPage.tsx.ejs` expects `Form.tsx.ejs` to accept). From there the user either keeps editing it as `.ejs` (retaining `entity.*` interpolation), or hand-converts it to a plain static file and drops the `.ejs` suffix - both forms are picked up by the Part C resolver on the next generation.
- Only writes into the override folder - **nothing in already-generated `src/` output changes** until the user next runs `create-forge` (scaffold) or `add:crud <entity>`, since those are the only two call sites that read the override folder at all.
- Refuses to overwrite an existing override file (no silent clobber over user edits), same "don't clobber" principle as `ensureEmptyDir` (§7a).

### Edge cases (locked as part of this design, not deferred)
1. **Partial override breaking a downstream contract** - e.g. overriding `Form.tsx`'s props so `Dialog.tsx.ejs`/`ListPage.tsx.ejs` (still built-in) no longer call it correctly. A real `tsc` failure, not preventable by create-forge; mitigated (not eliminated) by the eject command's contract-doc header comment.
2. **Typo'd override filename** - caught by Part C's unrecognized-file warning, not a hard failure.
3. **JS-only projects** - overrides are still authored as TypeScript (`.ts`/`.tsx`, plain or `.ejs`) and run through the same `detype` derivation as built-ins, preserving "author once in TS" (§5.1) even for user-supplied files. No separate JS-only override path.
4. **`add:crud` vs scaffold-time** - the resolver lives inside `writeCrudEntity()`/`writeCrudEntities()` (not duplicated per entry point), so both automatically respect overrides for free, per §7f's existing "one core implementation, two entry points" principle.
5. **Overrides added after entities already exist** - no retroactive regeneration of previously-generated files; consistent with existing "always-regenerated only when you re-run generation for that entity" behavior (§7f's output table), not a new inconsistency.
6. **Malformed override content** (invalid EJS, or a plain file with a syntax error) - surfaces as a render/build-time error, same failure mode as a broken built-in template; render errors get a clearer "error in your custom template at `<path>`" wrapper so it doesn't read as a create-forge bug.
7. **DataTable / shadcn / other non-CRUD templates** - explicitly **out of scope** for this section; only the per-entity CRUD glue (Part C's list) and the 4 new factory files (Part A) are overridable. `DataTable.tsx` and its `data-table-*` siblings stay fixed/built-in.

### Files to touch (implementation checklist)
New: `templates/core/lib/crud/{createOffsetCrudService,createCursorCrudService,createOffsetCrudHooks,createCursorCrudHooks}.ts.ejs`, `templates/crud/fields.ts.ejs`, `src/core/templateOverrides.js`, `src/core/ejectCrud.js`.
Changed: `templates/crud/service.ts.ejs`, `templates/crud/hook.ts.ejs`, `src/core/pathResolver.js` (4 factory `FIXED_MAP` entries + `field-meta` logical type), `src/core/crudFiles.js` (route every write through the resolver, write the 4 factory files), `src/core/manifest.js` + `src/core/contextBuilder.js` (`crudTemplatesDir`), `src/core/templateWriter.js` (plain-write sibling to `writeRenderedFile`), `src/cli.js` (new `eject:crud` command).
Tests: resolver prefers plain over `.ejs` over built-in; typo warning fires; factory files written once and only for pagination modes actually used; per-entity glue correctly imports/calls the factory; `fields.ts` written and matches `resolvedFields`; `eject:crud` no-clobber and both no-name/with-name forms.

### Open items for implementation time
- Exact TypeScript shape of the generic factories' config objects (e.g. whether `createOffsetCrudService` takes `basePath` alone and derives the five REST calls, or takes explicit per-call overrides) - not yet locked, decide when Part A is actually written.
- Whether `fields.ts`'s exported shape should include the codegen-only `zodExpr`/`defaultValueExpr` strings (currently leaning toward excluding them - runtime-meaningless, would just be dead weight in the bundle) - decide during Part B implementation.

---

## 7m. Resource operations à la carte (`resource --ops`) — Completed & Verified ✅ (2026-12-27)

Forcing all five CRUD operations on every resource generated dead code and offered writes nobody asked for. Operations are now picked per resource, and the choice reaches every layer.

### Command
- `create-forge resource <name> [--ops list,get,create,update,delete]`. `<name>` may be plural (`reports`; the singular is asked with a guessed default) or singular. `add:crud` is kept as an alias.
- No `--ops`: checkbox prompt with only the reads pre-ticked. The scaffold-time CRUD prompts ask the same question.
- `ops` is recorded per entity in `.create-forge.json`. Entries without it predate this section and mean all five.

### Structure
- **`src/core/operations.js`** — the registry, `--ops` parsing, and every "what does this selection need" question (pages, DataTable, form, addons).
- **`templates/crud/ops/<op>/`** — whole files owned by one operation (`*.tsx.ejs`) plus its fragments of shared files (`service.ejs`, `hook.ejs`, `row-menu.ejs`, ...).
- **`src/core/composeOps.js`** — joins the selected fragments and collects their imports; the shared shells (`templates/crud/*.ejs`) don't branch on operations.
- **`src/core/crudFiles.js`** — table of files per operation.

### Output changes
- `get` now has a page (`/<plural>/:id`) and a "View" row action; its hook was previously generated but unused.
- The create/edit dialog is split into `CreateDialog` and `EditDialog`. The record type moved from `validation.ts` to `types.ts`, so a read-only resource has no zod schema and doesn't need the forms addon.
- Mutations invalidate the resource's root query key, so they don't depend on which read operations exist.
- Writes without `list` have no page to live on: the components are generated and the CLI names the ones to place by hand.

### Bugs fixed on the way
- The test suite used `console.assert`, which never fails a run in Node; it now uses `node:assert`.
- Card-view, offset-paginated list pages imported a type from `@tanstack/react-table`, which card-only projects don't install (`tsc` failure).

### Verified
- `test/operations.test.js` checks all 31 operation combinations for leaked or missing code in each layer.
- All 11 `scripts/dev-gen.mjs` projects install, pass `tsc --noEmit` (TS ones) and build: Vite / Next App / Next Pages, Modular / Atomic, table / card, offset / cursor, one JS project.
- Real interactive CLI runs, plus view/edit/delete/create driven in a browser against a stubbed API (Vite).

### Known gaps / carried forward
- `--actions login,logout` (empty handlers with name, method and path) — deliberately left for a later version.
- No way to add an operation to an existing resource; re-running for the same name is refused.
- Relation fields render as a plain text input, not the async select §5.4 rule 5 describes.
- A field named `status` that isn't an enum renders a select with no options, so its form can't be submitted.
- `store.ts` (row-selection UI state) is generated with `list` but nothing uses it.
- **§7l needs a revision before it is built**: its Part A factories return all five operations at once, which conflicts with this section, and its override paths refer to the old template layout.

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
      ✅ Design locked 2026-07-12 - see §7f
      ✅ Pass 1: field-inference engine + entityResolver + crudFiles writer, Product proof entity - 2026-07-15, see §7h
      ✅ validation/types/service/hook/columns/filters/component/store templates, via existing PathResolver - see §7h
      ✅ @tanstack/react-table added as new gated dependency - see §7h
      ✅ .create-forge.json manifest written every scaffold - see §7h
      ✅ Interactive entity/field prompts - one-at-a-time loop, gated on 4 required addons - 2026-07-27, see §7i
      ✅ add:crud post-scaffold command - reads the manifest, reuses writeCrudEntity() - 2026-07-27, see §7j
      ✅ Data Table UI overhaul (row selection/actions/column-visibility/manual pagination), Vite routing via react-router-dom, card grid list view, fallback/mock data + banner - 2026-08-12, see §7k
      ✅ CRUD template overrides + generic hooks/services + eject:crud - design locked 2026-09-06, see §7l - not yet implemented
      ✅ Selectable operations (`resource --ops`), Atomic/cursor/card builds exercised - 2026-12-27, see §7m
      → `--actions` for non-CRUD endpoints; relation async select
      ✅ CONTRIBUTING.md engineering-conventions doc — design locked 2026-07-14, see §7g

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
- [x] CRUD generator design locked (schema format, field-inference rules, invocation, dependencies) - see §7f.
- [x] Interactive entity/field prompts for scaffold-time CRUD authoring - see §7i.
- [ ] CRUD generator produces working modules for all 5 test entities across both folder structures.
- [ ] Field-definition sourcing: shared field-block reuse + Zod-schema-first mode (`schemaSource: 'external'`, `add:crud`-only) implemented per §7f.
- [ ] `CONTRIBUTING.md` engineering-conventions doc generated per §7g (commands, data flow, git workflow, config-gated caching strategy, naming, code splitting).
- [x] `add:crud` post-scaffold command works against an existing scaffolded project via the `.create-forge.json` manifest - see §7j.
- [ ] ESLint + Prettier + Husky + CI/CD + VS Code settings included in output.
- [ ] Full matrix (12 combos × 3 PMs) passes.
- [x] Addon flag negation issue resolved (`--no-tanstack-query`/`--no-forms`/`--no-tailwind`/`--no-shadcn`).
- [ ] Documentation complete.
- [ ] Published to npm as `create-forge@1.0.0`.

---

*Last updated: `resource --ops` (2026-12-27) - see §7m for its open gaps. Before that: Data Table UI overhaul, Vite routing (react-router-dom), card grid list view, and fallback/mock data with a configure-your-backend banner complete (2026-08-12) - see §7k. Next: the remaining test modules (Customer/BlogPost/Task) through both entry points, Atomic structure, cursor pagination, and Phase 3 (ESLint/Prettier/Husky/CI/VS Code settings for generated projects).*
