# create-forge — Revised Implementation Plan (v2)

Reflects all locked decisions. Supersedes the original PROJECT-IMPLEMENTATION-PLAN.md.

---

## What Changed From v1

| Area | v1 | v2 (now) |
|------|----|----|
| **Name** | create-stackit | **create-forge** |
| **Language** | TS only (ambiguous) | **JS + TS** (authored in TS, JS derived via type-stripping) |
| **UI / State** | shadcn+MUI, Zustand+Redux (8 combos) | **shadcn + Zustand only** (Redux/MUI deferred) |
| **Folder structure** | not addressed | **Atomic + Modular** (build modular first) via PathResolver |
| **Next router** | not addressed | **App + Pages** via RouterResolver |
| **Package managers** | mentioned, not phased | **npm + pnpm + yarn** (bun excluded), detection + install, phased in |
| **Combos to test** | 40 (8×5) | **12 structural** (hand-test 6 TS, spot-check JS) |

Net effect: dropping Redux/MUI **frees** template time; resolvers + type-stripping + PM support **reinvest** it into architecture. Timeline stays ~14 weeks but work is redistributed toward a stronger foundation.

---

## Package Manager Support (cross-cutting — read once)

Supported: **npm, pnpm, yarn**. Excluded: bun.

Where it touches the build:
- **Detection** (Phase 1, Wk1): read `process.env.npm_config_user_agent` to detect how the user invoked the tool (`pnpm create forge` → pnpm). Fall back to a prompt.
- **Install step** (Phase 1, Wk3): run the right install (`npm install` / `pnpm install` / `yarn`) after scaffolding, with the right spinner.
- **No stray lockfiles** (Phase 1, Wk3): never ship a lockfile in templates; let the chosen PM generate its own.
- **Scripts are PM-agnostic** (`npm run dev` works everywhere) — only install + lockfile differ.
- **Quality hooks** (Phase 3): `prepare` script + Husky install invoked via the chosen PM.
- **`engines` + `.nvmrc`**: pin Node LTS regardless of PM.

A single `pmAdapter` module owns all of this so the rest of the code stays PM-blind.

---

# PHASE 1 — Core Scaffolding Engine (≈4 weeks)

**Goal:** A working tool that scaffolds a runnable Vite/Next + shadcn + Zustand project, in either structure, either router, either language, with the user's package manager.

## Week 1 — CLI, Prompts, PM Detection
**Build:**
- Repo + project structure + Node LTS + `.nvmrc` + `engines`
- CLI entry (commander)
- Prompts (inquirer): project name, bundler (Vite/Next), router (if Next: App/Pages), structure (Modular/Atomic), language (TS/JS), package manager, addons (React Query)
- `pmAdapter`: detect invoking PM, allow override

**Deliverables:**
- [ ] `src/cli.js`, `src/prompts.js`, `src/core/pmAdapter.js`
- [ ] All deps installed (commander, inquirer, ejs, fs-extra, chalk, ora, execa)

**Verification gate:** `npx create-forge` walks every prompt and prints the captured config object (incl. detected PM). No file generation yet.

**Day-1 smoke checks (before deep work):**
- [ ] Vite + React 19 + Zustand + React Query builds clean
- [ ] `detype` strips a sample `.tsx` (props interface + generics + `import type`) to clean `.jsx`

---

## Week 2 — Architecture Core: Resolvers + Type-Stripping
**Build (this is the heart of the tool):**
- `PathResolver` — logical type → physical path (**modular mapping first**)
- `RouterResolver` — page placement for App vs Pages
- Type-stripping pipeline — render TSX → if JS, run `detype` → write `.jsx`/`.js`
- EJS render utilities + context builder (injects resolver-derived imports)
- Core templates: `index`, `package.json.ejs`, `tsconfig.json.ejs` / `jsconfig.json.ejs`, `.gitignore`, `README`, `lib/utils.ts` (fixed location)

**Deliverables:**
- [ ] `src/core/pathResolver.js` + unit tests (modular, all logical types)
- [ ] `src/core/routerResolver.js` + unit tests
- [ ] `src/core/typeStrip.js` (wraps detype) + test
- [ ] `templates/core/`

**Verification gate:** resolver unit tests pass; a hand-fed context produces correct import strings for modular; type-strip turns a sample TS template into valid JS.

---

## Week 3 — Bundler Templates + Bundled shadcn + PM Install
**Build:**
- Vite templates (config, entry, index.html)
- Next App Router templates (`app/layout`, `app/page`)
- Next Pages Router templates (`pages/_app`, `pages/index`)
- **Bundle the 17 shadcn components** (button, input, table, dialog, alert-dialog, select, checkbox, textarea, label, radio-group, form, dropdown-menu, card, sonner, sheet, calendar, popover) + `lib/utils.ts`
- `pmAdapter` install step (npm/pnpm/yarn) with spinner; ensure no stray lockfiles

**Deliverables:**
- [ ] `templates/bundler/{vite,next-app,next-pages}/`
- [ ] `templates/ui/shadcn/` (17 components, authored in TS)
- [ ] PM-aware post-scaffold install working for all three PMs

**Verification gate:** generate a Vite project, install with each of npm/pnpm/yarn, `npm run dev` boots, shadcn Button renders.

---

## Week 4 — Zustand + React Query + Atomic + Validate
**Build:**
- Zustand store template
- React Query setup (queryClient, provider wiring)
- **Add Atomic mapping to PathResolver** (now both structures live)
- Smoke-test script: generate → install → build, automated

**Deliverables:**
- [ ] `templates/state/zustand/`, `templates/query/`
- [ ] PathResolver atomic mapping + tests
- [ ] `scripts/smoke.js` (CI-able)

**Phase 1 exit gate:**
- [ ] All **6 TS combos** generate, install, and `build` clean
- [ ] Spot-check **2-3 JS combos** build clean (derived output)
- [ ] Same module/page resolves correct paths + imports in BOTH structures
- [ ] App + Pages router both boot

---

# PHASE 2 — CRUD Generator (≈4 weeks)

**Goal:** `create-forge crud` reads a schema file, applies smart defaults, and emits a full CRUD module into the project's chosen structure/language.

## Week 5 — Schema Parser + Smart Defaults
- `schema.js`: parse + validate user schema file (`*.schema.ts`)
- `smartDefaults.js`: the 7 rules (name→searchable+required, email→searchable, date→sortable+filterable, status/select→filterable, amount/number→sortable, hidden→hide-all, explicit-override-wins)
- Schema template + docs for users

**Gate:** sample schema → enriched schema object with defaults correctly applied; overrides respected.

## Week 6 — CRUD Component Templates (resolver-aware)
- Authored in TS: `Form`, `Table`, `Card`, `FormDialog`, `DeleteDialog`, `TableWithActions`
- All imports flow through `PathResolver` (so they're correct in both structures)
- date fields → calendar+popover pattern; toasts → sonner; icons → lucide

**Gate:** components render against a test schema in a Vite+modular+TS project, no missing-component errors.

## Week 7 — Services, Hooks, Types, Validation, Constants
- `service.ts` (API client CRUD)
- `useFetch` + `useMutations` (React Query; mutations fire sonner toasts)
- `types.ts` (TS) / skipped in JS
- `validation.ts` (Zod — works in both JS and TS)
- `columns.ts`, `filters.ts`

**Gate:** hooks integrate with React Query; Zod validation matches form; types compile.

## Week 8 — Integration + Dual Structure + JS Derivation + 5 Modules
- Wire `crudGenerator` into CLI (`create-forge crud`)
- Barrel files for modular; direct imports for atomic
- JS derivation for all CRUD artifacts (skip types file, keep Zod)
- Generate + test 5 modules: Order, Product, Customer, BlogPost, Task

**Phase 2 exit gate:**
- [ ] 5 modules generate in both structures
- [ ] Forms validate + submit; tables search/filter/sort/paginate; dialogs work
- [ ] CRUD works in TS **and** derived JS
- [ ] 0 TypeScript errors, 0 runtime errors

---

# PHASE 3 — Code Quality Enforcement (≈3 weeks)

**Goal:** Every generated project ships with ESLint, Prettier, Husky, CI, and docs — PM-aware.

## Week 9 — ESLint + Prettier
- ESLint config (TS-aware; also valid for JS projects via overrides)
- Prettier config + ignore
- Quality generator writes configs; PM-aware lint/format scripts

**Gate:** `lint` + `format` run clean on generated TS and JS projects.

## Week 10 — Husky + GitHub Actions
- Pre-commit (format + lint-fix), pre-push (type-check for TS / lint for JS + tests)
- GitHub Actions workflow (matrix-friendly)
- `prepare` script invokes Husky via the chosen PM

**Gate:** bad commit blocked locally; CI workflow valid and green on a sample repo.

## Week 11 — VS Code Settings + Docs
- `.vscode/settings.json` (format-on-save, eslint fix)
- `CONTRIBUTING.md`, `FRESHERS-GUIDE.md` generated per project
- `tsconfig`/`jsconfig` correct per language

**Phase 3 exit gate:** generated project passes its own quality gate end-to-end with all three PMs.

---

# PHASE 4 — Testing & Publication (≈2-3 weeks)

## Week 12 — Full Matrix Testing
- Automated smoke across **12 structural combos** × **3 PMs** (prioritize: all 6 TS × 3 PMs thoroughly; sample JS)
- Cross-OS check (macOS primary; Linux via CI; Windows best-effort)
- Fix bugs surfaced

**Gate:** smoke matrix green.

## Week 13 — Docs + Examples
- Main README, quick-start, schema guide, structure guide
- 2-3 complete example projects committed
- Troubleshooting + FAQ

## Week 14 — npm Publish
- `npm publish` dry-run → fix metadata → publish `create-forge@1.0.0`
- Verify `npx create-forge` works fresh; `pnpm create forge` and `yarn create forge` too
- GitHub release + CHANGELOG

**Phase 4 exit gate:** installable and runnable via all three PM invocations; first external users succeed.

---

## Milestones

| Wk | Milestone |
|----|-----------|
| 1 | CLI flow + PM detection working |
| 2 | Resolvers + type-stripping proven (modular) |
| 3 | Vite/Next projects scaffold + install (all PMs) |
| 4 | **Phase 1 done** — 6 TS combos build, both structures, both routers |
| 8 | **Phase 2 done** — 5 CRUD modules, both structures, JS+TS |
| 11 | **Phase 3 done** — quality enforced, all PMs |
| 14 | **Phase 4 done** — create-forge@1.0.0 on npm |

---

## Build-Order Principles (carried from our discussion)

1. Generators never hardcode paths → ask `PathResolver`.
2. Template imports flow through the resolver → one template, correct imports per structure.
3. Router placement (`RouterResolver`) is separate from structure (`PathResolver`).
4. Author templates in **TS once**; derive JS via type-stripping (`detype`).
5. **Modular first, then atomic** — prove the resolver once.
6. `lib/utils.ts` fixed location; base alias `@/* → src/*` identical in both structures.
7. Avoid TS `enum` in templates (use `as const`); skip the types file in JS output.
8. All PM logic isolated in `pmAdapter` — rest of code stays PM-blind.
9. Smoke script (generate→install→build) exists from Phase 1, runs every week.

---

**🔒 Plan revised and consistent with all locked decisions. Ready to start Week 1.**
