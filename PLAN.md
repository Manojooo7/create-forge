# create-forge — Master Project Plan

**Project:** `create-forge`
**Goal:** Ship a polished, opinionated, production-grade CLI scaffolding tool for React/Next.js projects to npm as `create-forge@1.0.0`.
**Developer:** Manoj (sole developer — planning, architecture, implementation)
**Predecessor:** Prototyped earlier as `create-stackit`; superseded by the more structured `create-forge` architecture.
**Timeline:** 14 weeks, 4 phases.
**Status:** Week 1 complete & verified. Week 2 (PathResolver + RouterResolver + type-strip pipeline + EJS renderer + filesystem writer + core templates) complete & verified as of 2026-07-02 - see §7a. Next up: Week 3 (bundler-specific templates + bundled shadcn + PM install step).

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
| **Forms / validation** | React Hook Form v7 + Zod v3 | — |
| **Language** | TypeScript + JavaScript | TS authored once; JS derived mechanically via `detype` (no dual templates) |
| **Folder structures** | Modular + Atomic | **Modular built first**; Atomic added after PathResolver pattern proven |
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
- Atomic folder structure (added after Modular proves the PathResolver pattern)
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

## 8. The 12 Structural Combinations

Validation target for Phase 1. Six TS combos hand-tested; JS spot-checked.

Structural axes: **bundler (Vite / Next-App / Next-Pages) × language (TS / JS) × folder structure (Modular; Atomic deferred).**

| # | Bundler | Router | Language |
|---|---------|--------|----------|
| 1 | Vite | n/a | TS |
| 2 | Vite | n/a | JS |
| 3 | Next | App | TS |
| 4 | Next | App | JS |
| 5 | Next | Pages | TS |
| 6 | Next | Pages | JS |
| 7–12 | *(same six, across the second folder structure once Atomic lands)* | | |

Full matrix in Phase 4 additionally multiplies by **3 package managers** (npm, pnpm, yarn).

---

## 9. Roadmap At-a-Glance

```
Phase 1 (W1–4)  Core scaffolding engine
  W1  ✅ CLI + prompts + pmAdapter + detype smoke test
  W2  ✅ PathResolver + RouterResolver + type-strip pipeline + EJS renderer
      ✅ filesystem writer + core templates (package.json/tsconfig|jsconfig/.gitignore/README/lib-utils)
      ✅ fixed --no-x negation for addon flags
  W3  → Bundler templates (Vite/Next entry files) + bundled shadcn (17) + PM install step
  W4  → Zustand + React Query templates; add Atomic mapping to PathResolver
      → Validate all 12 combos (6 TS hand-tested, JS spot-checked)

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
- [ ] 17 shadcn components bundled and functional.
- [ ] Zustand + React Query + React Hook Form/Zod wired correctly.
- [ ] CRUD generator produces working modules for all 5 test entities across both folder structures.
- [ ] ESLint + Prettier + Husky + CI/CD + VS Code settings included in output.
- [ ] Full matrix (12 combos × 3 PMs) passes.
- [x] Addon flag negation issue resolved (`--no-tanstack-query`/`--no-forms`/`--no-tailwind`/`--no-shadcn`).
- [ ] Documentation complete.
- [ ] Published to npm as `create-forge@1.0.0`.

---

*Last updated: end of Week 2 (entering Week 3).*
