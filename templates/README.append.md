## Project Setup

This project was scaffolded with
[`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
and customized with `setup-next.js` using the following choices:

| Category             | Choice                                                                          |
| -------------------- | ------------------------------------------------------------------------------- |
| Language             | TypeScript                                                                      |
| Linter/Formatter     | [Biome](https://biomejs.dev/) (JS/TS/CSS/JSON/YAML/Markdown)                    |
| React Compiler       | Enabled                                                                         |
| Cache Components     | Enabled, with Partial Prefetching                                               |
| CSS                  | CSS Modules (Tailwind opt-out)                                                  |
| Project structure    | `src/` directory                                                                |
| Router               | App Router                                                                      |
| Import alias         | `@/*`                                                                           |
| Database             | [Neon](https://neon.com/) (Serverless Postgres)                                 |
| ORM                  | [Drizzle ORM](https://orm.drizzle.team/)                                        |
| Environment          | [zod](https://zod.dev/) schema in `src/env.ts`, checked on launch               |
| Testing              | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) |
| Test data            | [Fishery](https://github.com/thoughtbot/fishery) factories                      |
| Node version manager | [mise](https://mise.jdx.dev/)                                                   |
| Editor               | [Zed](https://zed.dev/) settings included                                       |

### Available Scripts

| Command               | Description                             |
| --------------------- | --------------------------------------- |
| `npm run dev`         | Start dev server (Turbopack)            |
| `npm run build`       | Production build                        |
| `npm run start`       | Start production server                 |
| `npm run cli`         | Run a command from `src/cli`            |
| `npm run console`     | REPL with `db` and repositories loaded  |
| `npm run lint`        | Check with Biome                        |
| `npm run format`      | Auto-fix with Biome                     |
| `npm run lint:fix`    | Auto-fix with Biome                     |
| `npm run db:generate` | Generate migrations from schema         |
| `npm run db:migrate`  | Run pending migrations                  |
| `npm run db:push`     | Push schema directly (dev shortcut)     |
| `npm run db:studio`   | Open Drizzle Studio (visual DB browser) |
| `npm run test`        | Run tests once                          |
| `npm run test:watch`  | Run tests in watch mode                 |
| `npm run typecheck`   | TypeScript type check (no emit)         |
| `npm run verify`      | Run tests + lint:fix + typecheck in one |
