---
paths:
  - "**/*.test.{ts,tsx}"
  - "vitest.config.mts"
  - "vitest.setup.ts"
---

# Testing

Load the `ns-testing` skill before writing or changing tests; it holds the
conventions and the rubric. This file holds what's specific to this project.

- Vitest with Testing Library, on jsdom. `vitest.setup.ts` adds the jest-dom
  matchers.
- `vitest.config.mts` gives tests a placeholder `DATABASE_URL` so `src/env.ts`
  parses. It points nowhere, so tests never reach a real database.
- Test data factories (Fishery) live in `src/factories/`, one per type, with the
  type beside its factory.
