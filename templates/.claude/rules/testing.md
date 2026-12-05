---
paths:
  - "**/*.test.{ts,tsx}"
  - "vitest.config.ts"
  - "vitest.setup.ts"
---

# Testing

Load the `ns-testing` skill before writing or changing tests; it holds the
conventions and the rubric. This file holds what's specific to this project.

- Vitest with Testing Library, on jsdom. `vitest.setup.ts` adds the jest-dom
  matchers.
- Biome's `noDuplicateTestHooks` is off, so a `describe` can have several
  `beforeEach` hooks, one concern each.
- `vitest.config.ts` gives tests a placeholder `DATABASE_URL` so `src/env.ts`
  parses. It points nowhere, so tests never reach a real database.
