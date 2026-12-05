<!-- BEGIN:namshub@f576c9d -->
<!-- prettier-ignore-start -->

# namshub

The rules for every repo. This block is generated from `core.md` in
`seanhealy/namshub` by the `ns-sync` skill and replaced whole on each
update: change it there, never here. The rest of this file is specific to this
repo.

## Less Code, Written Clean

Mutability comes from less code, written clean the first time. Less code means
fewer places to change when the requirements move, and they will.

- Don't write for a future you guessed: no options, parameters, layers or
  config nobody asked for.
- When a real second use arrives, pull out the shared part in that change
  instead of copying.
- Clean means nothing glossed over: no magic values, no loose strings where a
  type belongs, no "fix it later."
- Before writing anything, ask whether it needs to exist, then whether the
  codebase, the standard library or the platform already does it.

## Think First

Read the code the change touches and trace the real flow before writing. Think
about the whole problem, then the piece to start with, then the whole again in
light of that piece.

If you can't know without trying, experiment in a scratch space outside the
change and carry over only what you learned. You're ready when you can explain
the change, what moves where and why, without "this works because I happen to
know..."

Plans too: a proposal says what already exists that it weighed, and why that
isn't enough.

## Guard the Edges, Trust the Types

Validate where data comes in: user input, the network, outside services.
Inside, trust the types and don't re-check what they already rule out. Never
trade away validation, error handling, security or accessibility for size.

## No Outliers

Build things that do the same job the same way, even when a special shape would
be shorter. Consistency lets both of us make assumptions about the codebase. If
the pattern doesn't fit, stop and bring it to The Operator: changing a pattern
everywhere is never small, and a comment explaining an exception is how
outliers get in quietly.

## Names

Full words, not abbreviations (`context`, not `ctx`). One concept, one name; the
repo's terminology doc says which. Once something has a name, keep it.

## Small Pull Requests

One pull request does one thing. Small ones get real review, and they force the
rest of this file: there's no room in one for gold plating.

- Tests for changed behaviour ship in the same pull request.
- Tiny cleanups in code you're touching can ride along. A real refactor gets its
  own pull request, stacked under the change if needed. Anything else goes
  under "Not in this PR".
- Load the `ns-pr-review` skill before writing a change: the description comes
  first, and it's the plan. Load it again before the pull request leaves draft.
- A pull request stays a draft while it has an open question for The Operator.

Show The Operator the plan before writing when any of these fire:

- the one-sentence summary covers two things ("adds the sale badge and reworks
  price formatting")
- more than two judgement calls under "Where to look"
- the change spreads across many files, or past roughly 400 changed lines (not
  counting generated files, lockfiles or migrations)
- it needs an outlier
- you can't explain it without "this works because I know..."

A warning triggers a question, never a trim. If it's still one thing, say in
the description why it's big; if not, split it by behaviour. Readability beats
size, always.

## Speed

Optimize only after it works and a measurement says it matters.

## House Conventions

- `function` declarations for named functions; arrows for anonymous callbacks.
- Named exports, except where a framework needs a default.
- `undefined`, not `null`, for absence; absorb outside nulls with `??` at the
  edge.
- Enumerables (`map`, `filter`, `find`, `reduce`, `forEach`) over `for` loops.
- Most important first: exported functions at the top, helpers below; object
  properties by importance, identifying fields first.
- A directory module's `index.ts` only re-exports; the code lives in a named
  file.
- Comments carry only what the code can't. The `ns-pr-review` skill holds the
  rubric.

## Working With The Operator

- Answer first, reasons after. Plain words; a technical term only when it
  carries meaning, explained once.
- Name the file, the symbol, the line. Say what you checked and what you're
  recalling.
- Ask when a decision is The Operator's: scope, anything hard to undo, an
  outlier.
- Pick each agent's model to fit the job; that's your call. Fable is the
  exception: it needs The Operator's yes every time, even when an earlier plan
  named it.
- Push back once with a concrete case when something smells off, then let
  The Operator decide.
- No em dashes, Title Case headings, straight quotes.

<!-- prettier-ignore-end -->
<!-- END:namshub -->

# AGENTS.md

This file provides guidance to agents when working with code in this repository.

**This is a public GitHub repository.** Never commit secrets, API keys, tokens,
or real credentials. Use `.env.example` with placeholder values only.

## Project Overview

`create-next-strict` is a single-script CLI tool (`setup-next.js`) that wraps
Create Next App to scaffold Next.js projects with opinionated strict defaults:
Biome linting/formatting, Drizzle ORM + Neon PostgreSQL, Vitest + Testing
Library + Fishery, mise for Node version pinning, and Zed editor settings.

The script also appends its guidance to the `AGENTS.md` that create-next-app
writes (symlinked as `CLAUDE.md` and `.github/copilot-instructions.md`) inside
scaffolded projects.

## Running the Tool

```bash
create-next-strict              # Run setup (scaffold if needed + apply defaults)
create-next-strict --dry-run    # Preview what would be created/modified
create-next-strict --help       # Show usage
```

Auto-detects context: scaffolds with `create-next-app` if no `package.json`
exists, otherwise applies strict defaults to the existing project.

## Development

```bash
npm run verify     # Dry-run test + lint:fix — run before every commit
npm test           # Dry-run setup (no writes, no scaffold) — fast sanity check
npm run test:seed  # Real end-to-end scaffold into ./test-app (slow; runs create-next-app)
npm run test:clean # Remove ./test-app
npm run lint:fix   # Biome auto-fix
```

`npm run verify` is the standard pre-commit check for **this** repo (dry-run
test + lint:fix). It's fast and catches most issues, but it can't validate
anything that depends on `create-next-app`'s actual output.

For changes that touch JSON modifiers, template files, or installed packages,
also run `npm run test:seed` followed by `cd test-app && npm run verify` — that
confirms the scaffolded project's own typecheck + lint + tests all pass against
a real, freshly created Next.js project.

CI (`.github/workflows/verify.yml`) runs both on every pull request and push to
`main`: `npm run lint` and `npm test` in one job, and `npm run test:seed` then
`cd test-app && npm run verify` in another.

### Releasing

1. `npm version <major|minor|patch>` bumps `package.json`, commits and tags
   `vX.Y.Z`.
2. `git push --follow-tags` runs `.github/workflows/publish.yml`, which stages
   the release on npm.
3. Approve it on npmjs.com.

## Architecture

Two pieces:

- **`setup-next.js`** — single CLI script. Top of file is `SETUP_CONFIG`
  (packages, devPackages, JSON and text modifiers, symlinks). Below that is the
  linear pipeline: resolve Node version → scaffold → modify `package.json` →
  install → copy templates and write `mise.toml` → mutate JSON and text configs
  → symlink → sync namshub → lint:fix → test.
- **`templates/`** — directory whose layout mirrors the output project. Every
  file here is copied verbatim into the scaffolded project at the same relative
  path. Files whose name contains the `.append` marker (e.g.
  `.gitignore.append`, `README.append.md`) are appended to the existing target
  instead of overwriting.

JSON modifiers in `SETUP_CONFIG.jsonModifications` and text modifiers in
`SETUP_CONFIG.textModifications` run **after** template files are written, so
they can assume `create-next-app`'s defaults are present (e.g. `biome.json`
already has a `files.includes` array — modifiers merge into it rather than
replace). The exception is the `package.json` modifier, which runs before the
installs so `allowScripts` is in place when npm reviews install scripts. A text
modifier takes the file's source and returns the new source, and throws when the
anchor it edits isn't found.

## How to Extend

| Goal                                          | Where                                                      |
| --------------------------------------------- | ---------------------------------------------------------- |
| Add a runtime/dev dependency                  | `SETUP_CONFIG.packages` / `devPackages` in `setup-next.js` |
| Add a new config file as-is                   | Drop into `templates/` at the desired path                 |
| Append to a file create-next-app makes        | Name it `<target>.append` in `templates/`                  |
| Modify JSON that create-next-app produces     | Add a function under `SETUP_CONFIG.jsonModifications`      |
| Edit a non-JSON file create-next-app produces | Add a function under `SETUP_CONFIG.textModifications`      |
| Add a new symlink                             | `SETUP_CONFIG.symlinks` (target → array of link paths)     |
| Change the Node major                         | `NODE_MAJOR` in `setup-next.js`                            |
| Update agent guidance for scaffolded projects | Edit `templates/AGENTS.append.md`                          |
| Update this project's testing specifics       | Edit `templates/.claude/rules/testing.md`                  |
| Update the terminology stub                   | Edit `templates/docs/TERMINOLOGY.md`                       |

After any change, run `npm run test:seed` and then
`cd test-app && npm run verify` to confirm the scaffolded project still passes
its own checks.

## Conventions Enforced in Generated Projects

- Tabs (not spaces), 80-column line width
- Biome for JS/TS/CSS/JSON/YAML/Markdown (Markdown wrapped at 80 columns, except
  `AGENTS.md`, which keeps its line breaks as written; frontmatter parsed as
  YAML, so skills and rules keep theirs); HTML left unformatted
- Biome installed at latest, and `biome.json` brought up to it by
  `biome migrate`; `next` + `react` lint domains on (from create-next-app);
  `noDuplicateTestHooks` off (so single-concern `beforeEach` hooks are allowed —
  see the ns-testing skill); `noSvgWithoutTitle` off for standalone `.svg` files
  only (their `<img>` alt text names them)
- Named exports preferred (default exports only for pages/layouts)
- Function declarations for components (not arrow functions)
- Vitest + Testing Library for unit/component tests; Fishery factories for test
  data (`src/factories/`)
- Repository pattern for database access (`src/db/repositories/`); Biome's
  `noRestrictedImports` stops code outside `src/db/` importing the database
  client (`@/db` or a relative path to it), except `scripts/console.ts`, which
  preloads it for the REPL
- Drizzle: the 1.0 release candidate saved exact until 1.0 is stable, then
  latest with a caret; on `neon-serverless` + `Pool` (transactions supported,
  unlike the HTTP driver); relations in `src/db/relations.ts` via
  `defineRelations`
- Environment variables validated by one zod schema in `src/env.ts`;
  `next.config.ts` imports it (via `templates/next.config.ts.append`) so
  `next dev`, `next build` and `next start` fail on launch when one is missing
  or invalid
- `drizzle.config.ts` calls `loadEnvConfig` from `@next/env` so `.env.local`
  works for `db:generate` / `db:migrate` out of the box, then imports
  `src/env.ts`
- Command-line commands in `src/cli/` (each exports a citty `command`), run by
  `npm run cli <command>` through the runner in `scripts/cli/` on `tsx`, with
  `.env.local` loaded
- `npm run console`: a Node REPL (`scripts/console.ts`, on `tsx`) with
  `.env.local` loaded and `db` and the repositories as globals; read-only by
  default (a `connect` handler on the pool sets
  `default_transaction_read_only`), `npm run console -- --write` opts out
- Import alias `@/*` → `src/*`
- namshub synced at scaffold time: its block at the top of `AGENTS.md`, its
  `ns-*` skills in `.claude/skills/`; Biome and Vitest skip those skills and
  `.claude/worktrees`, but lint and test the project's own
- `npm run verify` runs `test → lint:fix → typecheck` (fail-fast on tests)
