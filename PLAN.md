# create-forge — Master Project Plan

**Project:** `create-forge`
**Goal:** Ship a polished, opinionated, production-grade CLI scaffolding tool for React/Next.js projects to npm as `create-forge@1.0.0`.
**Developer:** Manoj (sole developer — planning, architecture, implementation)
**Predecessor:** Prototyped earlier as `create-stackit`; superseded by the more structured `create-forge` architecture.
**Timeline:** 14 weeks, 4 phases.
**Status:** Week 1 complete & verified. Currently entering Phase 1, Week 2.

---

## 1. Product Vision

`create-forge` is an opinionated scaffolding CLI. Instead of offering every possible combination of tools (configuration explosion), it makes **curated, locked choices per category** and generates a clean, production-ready project skeleton with sensible defaults.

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

### Implemented files
- **`src/core/pmAdapter.js`** — PM detection; install/run commands; lockfile names; `allLockfileNames()` for template cleanup.
- **`src/prompts.js`** — full interactive config via `@inquirer/prompts`; Next-only conditional router question; PM auto-default.
- **`src/cli.js`** — Commander orchestration; flag-based overrides; clean `ExitPromptError` handling (Ctrl-C); config summary printer.

### Verified combos
- Next + App Router
- Next + Pages Router
- Vite (router shows `n/a`)

### Day-1 `detype` smoke check — PASSED
Strips cleanly: interfaces, type aliases, `import type`, generics, typed `useState`, return-type annotations, `as const`.
Preserved intact: runtime code including optional chaining.

### Known open issue
- The `--react-query` boolean flag has **no negation form** (`--no-react-query`), so the interactive prompt still fires when the flag is absent. Fix planned for Week 2.

### ⚠️ Important gap (current reality)
There is **no file/code yet that actually generates the project directory**. In `src/cli.js`, the scaffold step is a `// TODO` placeholder — it prints `✓ Project scaffolding ready!` and a `cd ... && npm install` hint, but **nothing is written to disk**. The three Week-1 files only handle the "decide WHAT to build" stage (collect config → print summary → exit). The actual generation engine (PathResolver, RouterResolver, template rendering, `detype` pipeline, filesystem writer, template files) is the core Week 2–4 work.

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
  W2  → PathResolver + RouterResolver; fix --no-react-query; filesystem writer
  W3  → EJS template rendering + detype pipeline; bundler templates
  W4  → Bundled shadcn (17) + Zustand + React Query templates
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
- [ ] `--react-query` negation issue resolved.
- [ ] Documentation complete.
- [ ] Published to npm as `create-forge@1.0.0`.

---

*Last updated: end of Week 1 (entering Week 2).*