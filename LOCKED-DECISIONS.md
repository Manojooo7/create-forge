# create-forge — Locked Decisions

**Status: 🔒 LOCKED — Ready to build**

---

## Project Identity

| | |
|---|---|
| **Package name** | `create-forge` |
| **Command** | `npx create-forge` |
| **License** | MIT |
| **Repository** | Public GitHub |
| **Maintenance** | Long-term |

---

## Tech Stack

| Component | Choice |
|-----------|--------|
| **Node** | LTS (20) |
| **React** | 19 |
| **Language** | JavaScript **and** TypeScript (user picks; no Babel — Vite/Next compile natively) |
| **Bundlers** | Vite + Next.js |
| **Next router** | Both App + Pages |
| **UI** | shadcn/ui (pre-bundled, Option B) |
| **State** | Zustand |
| **Data fetching** | TanStack React Query v5 |
| **Forms** | React Hook Form v7 |
| **Validation** | Zod v3 |
| **Icons** | lucide-react |
| **Dates** | date-fns |
| **Toast** | sonner |

**Deferred to later (additive, no refactor):** Redux Toolkit, MUI

---

## Folder Structures (both supported)

- **Modular** (feature-based) — build FIRST, validate resolver pattern
- **Atomic** (design system) — add after modular proven

Handled via `PathResolver` (logical type → physical path) so templates stay shared. Page placement handled separately by `RouterResolver` (App vs Pages).

---

## Bundled shadcn Components (17 — LOCKED)

```
button          input           table
dialog          alert-dialog    select
checkbox        textarea        label
radio-group     form            dropdown-menu
card            sonner          sheet
calendar        popover
```

**Why each:**
- CRUD core: button, input, table, dialog, alert-dialog, select, checkbox, textarea, label, radio-group, form, dropdown-menu, card
- sonner → toasts in mutation hooks
- sheet → mobile filter panel
- calendar + popover → date picker for `date` fields
- (form uses react-hook-form + zod under the hood)

---

## Extra npm Dependencies

```json
{
  "dependencies": {
    "react": "^19",
    "react-dom": "^19",
    "zustand": "latest",
    "@tanstack/react-query": "^5",
    "react-hook-form": "^7",
    "@hookform/resolvers": "latest",
    "zod": "^3",
    "lucide-react": "latest",
    "date-fns": "latest",
    "sonner": "latest",
    "react-day-picker": "latest"
  }
}
```

---

## Combination Matrix (12 to validate)

Adding the JS/TS dimension doubles the 6 structural combos to 12.

| # | Bundler | Router | Structure | Lang |
|---|---------|--------|-----------|------|
| 1 | Vite | — | Modular | TS |
| 2 | Vite | — | Modular | JS |
| 3 | Vite | — | Atomic | TS |
| 4 | Vite | — | Atomic | JS |
| 5 | Next | App | Modular | TS |
| 6 | Next | App | Modular | JS |
| 7 | Next | App | Atomic | TS |
| 8 | Next | App | Atomic | JS |
| 9 | Next | Pages | Modular | TS |
| 10 | Next | Pages | Modular | JS |
| 11 | Next | Pages | Atomic | TS |
| 12 | Next | Pages | Atomic | JS |

**Validation shortcut:** you don't need to hand-test all 12 if you adopt type-stripping (below). Test all 6 TS combos thoroughly, then spot-check that JS output compiles/runs for 2-3 — since JS is mechanically derived from TS, not hand-written.

---

## Architecture Principles (don't violate these)

1. **Generators never hardcode paths** — always ask `PathResolver`.
2. **Imports inside templates go through the resolver** — same `.ejs`, correct imports per structure.
3. **Router placement ≠ structure** — two separate resolvers.
4. **`lib/utils.ts` fixed location** in both structures (shadcn's `cn()` depends on it).
5. **Base alias `@/* → src/*`** identical in both structures; only sub-paths differ.
6. **Author templates once in TS; derive JS by type-stripping** — don't hand-maintain two copies (see strategy below). Generator outputs `.ts`/`.tsx` directly, or strips types to emit `.js`/`.jsx`.
7. **Build modular first, fully** — then atomic is just another mapping.

---

## JS + TS Strategy — Author Once, Derive JS

**The trap:** maintaining `.ts.ejs` AND `.js.ejs` for every template doubles your work and guarantees drift (you'll fix a bug in the TS version, forget the JS one).

**The smarter way:** author every template in **TypeScript only**, then mechanically strip types to produce JS. TS is a superset of JS — removing type annotations, interfaces, and generics yields valid JS.

### Tooling options (pick one in Week 2)

| Tool | How it works | Notes |
|------|-------------|-------|
| **`ts-blank-space`** | Replaces type syntax with whitespace, preserves line/col | Fast, by the TS team's ethos; great for source-mapped output |
| **`detype`** | Purpose-built "TS → JS for scaffolding tools" | Designed exactly for this use case; cleans up nicely |
| **esbuild transform** | `esbuild.transform(code, { loader: 'tsx' })` | You likely already have esbuild via Vite; strips types + can keep JSX |

My pick: **`detype`** — it exists specifically for create-* tools, handles `.tsx`, and produces clean output (not whitespace-filled). Fall back to esbuild if you want zero extra deps.

### Generation flow

```
template.tsx.ejs
   │
   ├─ render EJS with context  → valid TSX string
   │
   ├─ language === 'ts'  → write OrderForm.tsx
   │
   └─ language === 'js'  → detype(tsxString) → write OrderForm.jsx
```

One template. Two outputs. No drift.

### JS-specific gotchas to handle

When emitting JS, a few things need attention beyond stripping:

- **`types/Order.ts`** has nothing left after stripping (it's pure interfaces). For JS, either skip the types file entirely, or emit a JSDoc `@typedef` version for editor hints. *Recommendation: skip it in JS, since the Zod schema is the runtime source of truth anyway.*
- **Zod** works identically in JS — it's runtime validation, no types needed. `validation.js` stays useful.
- **Type-only imports** (`import type { Foo }`) must be dropped, not converted. detype/esbuild handle this.
- **Enums** — avoid TS `enum` in templates (doesn't strip cleanly); use `as const` objects instead, which are valid JS already.
- **tsconfig vs jsconfig** — TS projects get `tsconfig.json`; JS projects get `jsconfig.json` (same `@/*` paths) so the alias still resolves in editors.

### Why this matters for your timeline

Without type-stripping: ~80 template files × 2 = 160 files to write and keep in sync.
With type-stripping: ~80 template files, JS derived automatically. **Roughly halves Phase 1 + Phase 2 template work** and eliminates an entire class of "JS and TS drifted apart" bugs.

---

## Phase 1 — Week 1 Starting Tasks

```
[ ] Create GitHub repo: create-forge
[ ] Init project structure
[ ] Set up Node LTS + .nvmrc
[ ] Install CLI deps (commander, inquirer, ejs, fs-extra, chalk, ora, execa)
[ ] Build CLI entry (src/cli.js)
[ ] Build prompts (src/prompts.js) — bundler, router, structure, language, addons
[ ] Verify: npx create-forge shows all prompts and captures choices
```

**Week 1 verification gate:** Running the CLI walks through all prompts and prints the captured config object. No generation yet — just prove the CLI flow.

---

## Pre-Build Smoke Check (do this Day 1)

Before building deep, spin up a throwaway to confirm React 19 plays nice:

```bash
npm create vite@latest rtest -- --template react-ts
cd rtest && npm i react@19 react-dom@19 zustand @tanstack/react-query
npm run build
```

If that builds clean, you're safe to commit to React 19 + Zustand + RQ. (MUI/Redux check deferred since they're dropped for now.)

**Also test type-stripping** — confirm your chosen tool produces clean JS from a sample TSX component:

```bash
npx detype@latest sample.tsx sample.jsx   # then eyeball sample.jsx
```

Verify it strips a component with props interface, generics, and type-only imports cleanly. If `detype` output looks good, lock it as your JS-derivation tool for Week 2.

---

## What "Later" Looks Like (so you can ignore it now)

Adding Redux/MUI later = purely additive:
- New folders: `templates/state/redux/`, `templates/ui/mui/`
- New CLI choices in prompts
- PathResolver untouched (it doesn't care about UI/state lib)
- Existing combos unaffected

No refactor. That's the payoff of locking the architecture now.

---

**🔒 All decisions locked. Architecture sound. Scope tight. Ready to build.**
