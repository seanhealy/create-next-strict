## Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router)
- **Language:** TypeScript
- **Database:** [Neon](https://neon.com/) (Serverless Postgres)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team/) 1.0, on the release
  candidate (`rc` tag) until 1.0 is final
- **Linter/Formatter:** [Biome](https://biomejs.dev/) for
  JS/TS/CSS/JSON/YAML/Markdown
- **Testing:** [Vitest](https://vitest.dev/) +
  [Testing Library](https://testing-library.com/)
- **Node version manager:** [mise](https://mise.jdx.dev/)
- **Environment variables:** validated by a [zod](https://zod.dev/) schema in
  `src/env.ts`

## Project Structure

This project uses the `src/` directory layout with the App Router:

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── dashboard/
│   │   ├── page.tsx
│   │   └── _components/                # Scoped components of /dashboard
│   │       └── <Name>/
│   │           ├── index.ts
│   │           ├── <Name>.tsx
│   │           ├── <Name>.test.tsx
│   │           ├── _components/        # Scoped components, same shape
│   │           └── _hooks/             # Scoped hooks, used only by <Name>
│   │               └── <useName>/
│   │                   ├── index.ts
│   │                   ├── <useName>.ts
│   │                   └── <useName>.test.ts
│   └── ...
├── components/           # Shared components, outside the router
│   └── <Name>/           # Same shape, including _components/ and _hooks/
├── hooks/                # Shared hooks
│   └── <useName>/        # Same shape as a component folder
├── db/
│   ├── index.ts          # Drizzle client + Neon connection
│   ├── schema.ts         # Table definitions
│   ├── relations.ts      # Relations for relational queries
│   └── repositories/     # Repository pattern for DB access
│       ├── index.ts      # Barrel export
│       └── example.ts    # Example repository
├── cli/                  # Command-line commands (see below)
│   └── env.ts
├── env.ts                # Environment variable schema
└── ...
scripts/
├── cli/                  # The runner behind `npm run cli`, not commands
└── console.ts            # `npm run console`: REPL with db and repositories
```

## Component Organization

- Use **design system patterns**: build a consistent library of reusable,
  composable UI components with clear props interfaces rather than one-off
  inline markup.
- **Shared components**, used by more than one page or component, go in
  `src/components/<Name>/`, outside `src/app`.
- **Scoped components**, used by only one page or component, go in a
  `_components/<Name>/` folder beside it. Inside `src/app` the underscore prefix
  makes it a Next.js private folder, which keeps it out of routing; elsewhere it
  marks the folder as private to its parent.
- **Scoped hooks**, used by only one page or component, go in a
  `_hooks/<useName>/` folder beside it. **Shared hooks**, used by more than one
  page or component, go in `src/hooks/<useName>/`.
- **One folder per component or hook**, as a directory module (see namshub's
  House Conventions): the source in `<Name>.tsx` or `<useName>.ts`, its test
  beside it. Children nest the same way, recursively. The `index.ts` is the
  folder's public export: code outside the folder imports from the folder, never
  from a file inside it.

## Database & Repository Pattern

- All database interactions go through **repositories** in
  `src/db/repositories/`.
- Each repository encapsulates queries for a specific domain (e.g.,
  `UserRepository`, `PostRepository`).
- Never import `db` outside `src/db/`: always go through a repository. Biome's
  `noRestrictedImports` enforces this. The one exception is
  `scripts/console.ts`, which preloads `db` for the REPL. The console is
  read-only by default and `npm run console -- --write` opts out. That guards
  against accidents; it is not a security boundary, since a session can switch
  read-only off.
- Use UUIDs for all database primary keys: never sequential/guessable IDs.
- Define tables in `src/db/schema.ts` using Drizzle's schema API, and relations
  in `src/db/relations.ts` with `defineRelations`.
- Use `npm run db:generate` to create migrations after schema changes, then
  `npm run db:migrate` to apply them.

## Command-Line Commands

`npm run cli <command> -- <arguments>` runs a command from `src/cli` with
`.env.local` loaded, so people and agents can run code against the app.
`npm run cli` alone lists the commands with their descriptions.

- The path under `src/cli`, without `.ts`, is the command's name:
  `src/cli/users/list.ts` runs as `npm run cli users/list`. The runner is in
  `scripts/cli/`; keep it out of `src/cli`.
- Every `.ts` file in `src/cli` is a command and must export `command`, because
  the runner imports them all to list them. Put helpers and shared code
  elsewhere, for example `src/lib`.
- A command must not throw when imported, because the runner imports every
  command to list them. Do validation and other work inside `run`.
- A command exports `command`, built with `defineCommand` from
  [citty](https://github.com/unjs/citty): `meta.description` for the listing,
  `args` for its flags and positional arguments, `run` for the work. citty
  parses the arguments and prints usage for `--help`.
- Go through repositories for data, as anywhere else.
- Test each command beside it, as `src/cli/<name>.test.ts`.

## Environment Variables

- Every environment variable is declared in the zod schema in `src/env.ts`. Read
  variables from its `env` export, never from `process.env`.
- `next.config.ts` imports `src/env.ts`, so `npm run dev`, `npm run build` and
  `npm run start` fail on launch when a variable is missing or invalid, naming
  each one.
- When you add a variable, add it to the schema and to `.env.example`.

## Caching

This project runs with Next.js Cache Components (`cacheComponents` and
`partialPrefetching` in `next.config.ts`). Pages prerender into a static shell
by default, and every read of uncached or request data has to be either cached
or streamed. `next build` fails on anything else.

- **Cache** shared data with `"use cache"` at the top of an async function or
  component, paired with `cacheLife` and a `cacheTag` (all from `next/cache`).
- **Stream** per-request data by rendering the component that reads it inside
  `<Suspense>`.
- Read `cookies()`, `headers()` and `searchParams` outside cached scopes and
  pass the values in as arguments.
- After a write, call `updateTag` from a Server Action, or
  `revalidateTag(tag, "max")` from a Route Handler.
- Every repository method starts with `await io()`;
  `src/db/repositories/example.ts` says why. Keep that line in new repositories.
- Don't call repositories inside `after()` from a Server Component; Next rejects
  `io()` there. Use a Server Action or Route Handler instead.
- Cached database reads run during `next build`, so the build needs a reachable
  `DATABASE_URL`.

The docs matching the installed Next.js version are in
`node_modules/next/dist/docs/`; start with `app/getting-started/caching.md`.

## Routing

Routes are typed (`typedRoutes` in `next.config.ts`): a `Link` `href` or a
`router.push` to a route that doesn't exist fails `npm run typecheck`. A wrapper
component types its `href` prop as `Route` from `next`.

## Coding Conventions

- **Indentation:** Tabs (not spaces)
- **Line width:** 80 columns
- **Import alias:** `@/*` maps to `src/*`
- **Imports:** Auto-organized by Biome
- **Terminology:** One concept, one name. docs/TERMINOLOGY.md says which; add to
  it when a concept gets a name.
- **File references in conversation text** use project-relative paths (e.g.,
  `src/db/schema.ts:14`), not absolute paths. The project root is the implicit
  base.

## Testing Conventions

The `ns-testing` skill holds the testing conventions; `.claude/rules/testing.md`
holds this project's specifics.

## Commands

| Command               | Description                             |
| --------------------- | --------------------------------------- |
| `npm run dev`         | Start dev server (Turbopack)            |
| `npm run build`       | Production build                        |
| `npm run start`       | Start production server                 |
| `npm run verify`      | Run tests + lint:fix + typecheck in one |
| `npm run cli`         | Run a command from `src/cli`            |
| `npm run console`     | Read-only REPL; `-- --write` to write   |
| `npm run db:generate` | Generate migrations from schema         |
| `npm run db:migrate`  | Run pending migrations                  |
| `npm run db:push`     | Push schema directly (dev shortcut)     |
| `npm run db:studio`   | Open Drizzle Studio (visual DB browser) |
| `npm run test`        | Run tests once                          |
| `npm run test:watch`  | Run tests in watch mode                 |

## Before Submitting Changes

Run `npm run verify` to run tests, auto-fix lint issues, and typecheck.
