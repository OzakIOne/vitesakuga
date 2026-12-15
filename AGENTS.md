# AGENT GUIDELINES FOR ViteSakuga

ViteSakuga is a fullstack web application built with React 19, TanStack Start, TanStack Router, Better Auth, Kysely, Drizzle ORM, TanStack Form, Effect Schema, YumCSS, Ark UI v5, and Effect V4 emphasizing a client-first, type-safe architecture with full-stack capabilities.

---

## Pre-launch Evolution

Vitesakuga has not launched and has no production users or production data. Revisit this policy before the first production deployment.

- Optimize for the smallest coherent design that represents the product today.
- Remove obsolete code, schemas, APIs, configuration, aliases, and transitional paths directly.
- Do not add backward-compatibility shims, legacy aliases, dual-read or dual-write paths, or data-preserving backfills unless the user explicitly asks for them.
- Internal interfaces are not public compatibility contracts. Update their callers and tests atomically when they change.
- Development and test data are disposable. Prefer recreating those databases over complicating the product to preserve local data.
- Treat migration history as a replaceable development baseline, but keep the checked-in migration chain and setup workflow coherent. Do not rewrite an already-applied migration without also resetting affected development and test databases.
- Preserve database invariants, transactional safety, migration idempotence, and deterministic setup. These are correctness properties, not backward-compatibility requirements.
- Consolidate the migration baseline only as an explicit, coordinated change rather than as incidental work in a feature branch.

## Package Manager

**Always use pnpm 12** (`pnpm install`, `pnpm add`, `pnpm run <script>`, `pnpm exec <bin>`); npm, yarn and bun are not used in this project. `packageManager` in `package.json` pins the pnpm version, and the flake dev shell (`nix develop`) provides pnpm and Node.js 26; do not install Node or pnpm globally for this repository. Env-dependent scripts (`dev*`, `build*`, `start`, `server`, `infra:*`, `test:ee*`) run through `varlock run --`, which loads and validates the stage env file selected by `APP_ENV`.

## Build, Lint, and Test Commands

### General Commands

- build: `APP_ENV=production NODE_ENV=production vite build --mode production` (prod stage)
- build:dev: `APP_ENV=development NODE_ENV=production vite build --mode development` (dev stage; `APP_ENV` picks `.env` for Varlock, `NODE_ENV` keeps React's production runtime)
- db: drizzle-kit
- db:dev / db:local / db:prod: drizzle-kit pinned to the stage (`STAGE=dev|local|prod`)
- dev: `APP_ENV=development NODE_ENV=development vite dev --mode development --host` (dev stage; overrides Turnstile with Cloudflare test keys and `VITE_TURNSTILE_REQUIRED=0`)
- dev:local: `APP_ENV=test NODE_ENV=test DATABASE_DRIVER=local vite dev --mode test --host --port 3200` (`.env.test`, Docker Postgres + rustfs; same Turnstile overrides)
- dev:prod: `APP_ENV=production NODE_ENV=production vite dev --mode production --port 3300` (`.env.production`, prod infra)
- dcu / dcd: start / stop the local Docker stack
- neonctl: Neon CLI
- infra:dev / infra:destroy: Alchemy dev / destroy for `infra/alchemy.run.ts` (dev stage)
- infra:deploy / infra:deploy:prod: build, `scripts/check-prod-build.mjs`, then Alchemy deploy (dev / production stage)
- infra:destroy:prod: Alchemy destroy (production stage)
- infra:preproduction: `github:preproduction` then `infra:deploy`
- github:preproduction / github:production: Alchemy deploy of `infra/github-environment.run.ts` (GitHub environment + secrets)
- format: oxfmt --write .
- format:check: oxfmt --check .
- lint: `TSRS_FAST=1 effect-tsgo oxlint . --fix`
- lint:check: `TSRS_FAST=1 effect-tsgo oxlint . --type-check --type-aware`
- knip: unused files, dependencies, and exports (`knip.json`; runs in CI)
- knip:production: `knip --production --include files,dependencies`
- typecheck: `tsrs --noEmit --fast` (Effect-patched Rust `tsrs` compiler)
- typecheck:tsc: `effect-tsgo tsc --noEmit` (Effect-patched Go `tsc` fallback)
- server: preview the existing Vite build output with `vite preview`
- start: varlock run -- node .output/server/index.mjs
- test: vitest -w
- test:deployment: `vitest run scripts/cloudflare-release.test.mjs` (deployment monitor/rollback)
- test:sigil: `vitest run --environment happy-dom src/app/sigil.test.ts`
- test:ee:scene: `vitest run e2e/scene/` (full-stack Sigil `Scene` E2E suite in happy-dom + PGlite)
- test:ee: playwright test --config=e2e/playwright.config.ts (browser-native specs only: passkey, convert, upload)
- test:ee:ui: Playwright UI mode
- test:ee:lightpanda: Playwright e2e over the Lightpanda CDP endpoint (`e2e/setup-cdp.mjs`, `e2e/playwright.lightpanda.config.ts`)

### Type checking

`pnpm run prepare` runs `effect-tsgo patch --typescript --oxlint --tsrs`, patching the installed `tsrs`, `oxlint` (native binding + config declarations), and `typescript` binaries in place with `@effect/tsgo`.

`pnpm run typecheck` runs `tsrs --noEmit --fast`: the Effect-patched [`tsrs`](https://github.com/oxc-project/tsrs) Rust port of TypeScript 7.1 RC installed as a direct devDependency (pinned to match `@effect/tsgo`). It runs no Effect diagnostics of its own because `diagnostics` stays `false` in `tsconfig.json`; Oxlint owns those rules, while Effect quick fixes, refactors, and completions remain in the patched `tsrs` language server. `pnpm run typecheck:tsc` stays available to cross-check against Go `tsc`.

`lint` and `lint:check` run `TSRS_FAST=1 effect-tsgo oxlint` with `--type-check --type-aware`. Because `oxlint-tsgolint` is removed and `tsrs` is installed, both `effect-tsgo oxlint` and patched plain `oxlint` route all type-aware rules — including `effecttsgo/*` — directly through the Effect-patched `tsrs` linter (`tsrs --lint`). Go `tsgolint` profiling variables (`OXLINT_TSGOLINT_TRACE`, `_CPU`, `_HEAP`, `_ALLOCS`) do not apply. Because `.oxlintrc.json` excludes `*.test.*` and `tools/oxlint/anti-slop/**` via `ignorePatterns`, `pnpm run typecheck` (`tsrs --noEmit --fast`) remains in CI alongside `lint:check` to guarantee full-project type checking (including tests and `.test-d.ts` files). Run `pnpm run lint:check` and `pnpm run typecheck` when validating.

### Testing

The project uses `vitest` for testing.

- **Run Tests (watch mode)**: `pnpm run test` (runs `vitest -w`)
- **Run All Tests (single pass)**: `pnpm exec vitest run`
- **Run a Single Test File**: `pnpm exec vitest run <path/to/test-file.test.ts>`
- **Run a Specific Test by Name**: `pnpm exec vitest run -t "Test suite name" -t "specific test name"`

### Database Commands (Drizzle Kit)

- **Generate Migrations**: `pnpm run db generate` (runs `drizzle-kit generate`)
- **Push Schema Changes**: `pnpm run db push` (runs `drizzle-kit push`)
- **Apply Migrations**: `pnpm run db migrate` (runs `drizzle-kit migrate`)
- **Stage-specific**: `STAGE=local|dev|prod pnpm run db <command>` loads the matching env file (`.env`, `.env.test`, `.env.production`). Shorthand scripts: `pnpm run db:dev <command>`, `pnpm run db:local <command>`, `pnpm run db:prod <command>`
- **Upgrade Migration Folder**: `drizzle-kit up` (v0 → v1 structure)

## General Code Style Principles

- **Type Safety**: Prioritize strong typing.
- **Consistency**: Adhere to existing patterns and conventions within the codebase.
- **Functional Programming**: Favor pure functions and immutability where appropriate.
- **Error Handling**: Server functions should generally throw errors, allowing callers to handle them. Use `try-catch` blocks sparingly in server functions.

## Detailed Guidelines

### Repository documentation

- Before implementing, debugging, or reviewing application changes, inspect the relevant documents under `/docs` for existing product behavior, architecture decisions, domain context, conventions, and known constraints. Treat the documentation as part of the repository’s source of truth and update it when the change makes it stale.

### Documentation synchronization

- When adding a feature or substantially modifying backend code, update the relevant documentation under `/docs` in the same change. Keep `docs/features.md` current for user-visible behavior and update the relevant domain or architecture document when implementation details change.

For more specific guidelines, refer to the following documents:

- [TypeScript & React Conventions](./docs/typescript-react-conventions.md)
- [Server Functions & API Design](./docs/server-functions-api.md)
- [Database Conventions (Drizzle ORM & Kysely)](./docs/database-conventions.md)
- [Project Structure & File Conventions](./docs/project-structure.md)
- [Feature Implementation Guidelines](./docs/feature-implementation-guidelines.md)
- [Additional Resources](./docs/additional-resources.md)

## Plan Mode

- Make the plan extremely concise. Sacrifice grammar for the sake of concision.
- At the end of each plan, give me a list of unresolved questions to answer, if any.

## Core Principles

Write code that is **accessible, performant, type-safe, and maintainable**. Focus on clarity and explicit intent over brevity.

### Type Safety & Explicitness

- Use explicit types for function parameters and return values when they enhance clarity
- Prefer `unknown` over `any` when the type is genuinely unknown
- Use const assertions (`as const`) for immutable values and literal types
- Leverage TypeScript's type narrowing instead of type assertions
- Use meaningful variable names instead of magic numbers - extract constants with descriptive names

### Modern JavaScript/TypeScript

- Use arrow functions for callbacks and short functions
- Prefer `for...of` loops over `.forEach()` and indexed `for` loops
- Use optional chaining (`?.`) and nullish coalescing (`??`) for safer property access
- Prefer template literals over string concatenation
- Use destructuring for object and array assignments
- Use `const` by default, `let` only when reassignment is needed, never `var`

### Async & Promises

- Always `await` promises in async functions - don't forget to use the return value
- Use `async/await` syntax instead of promise chains for better readability
- Handle errors appropriately in async code with try-catch blocks
- Don't use async functions as Promise executors

### React & JSX

- Use function components over class components
- Call hooks at the top level only, never conditionally
- Specify all dependencies in hook dependency arrays correctly
- Use the `key` prop for elements in iterables (prefer unique IDs over array indices)
- Nest children between opening and closing tags instead of passing as props
- Don't define components inside other components
- Use semantic HTML and ARIA attributes for accessibility:
  - Provide meaningful alt text for images
  - Use proper heading hierarchy
  - Add labels for form inputs
  - Include keyboard event handlers alongside mouse events
  - Use semantic elements (`<button>`, `<nav>`, etc.) instead of divs with roles

### Error Handling & Debugging

- Remove `console.log`, `debugger`, and `alert` statements from production code
- Throw `Error` objects with descriptive messages, not strings or other values
- Use `try-catch` blocks meaningfully - don't catch errors just to rethrow them
- Prefer early returns over nested conditionals for error cases

### Code Organization

- Keep functions focused and under reasonable cognitive complexity limits
- Extract complex conditions into well-named boolean variables
- Use early returns to reduce nesting
- Prefer simple conditionals over nested ternary operators
- Group related code together and separate concerns

### Security

- Add `rel="noopener"` when using `target="_blank"` on links
- Avoid `dangerouslySetInnerHTML` unless absolutely necessary
- Don't use `eval()` or assign directly to `document.cookie`
- Validate and sanitize user input

### Performance

- Avoid spread syntax in accumulators within loops
- Use top-level regex literals instead of creating them in loops
- Prefer specific imports over namespace imports
- Avoid barrel files (index files that re-export everything)
- Use proper image components (e.g., Next.js `<Image>`) over `<img>` tags

### Framework-Specific Guidance

**React 19+:**

- Use ref as a prop instead of `React.forwardRef`

## Testing

- Write assertions inside `it()` or `test()` blocks
- Avoid done callbacks in async tests - use async/await instead
- Don't use `.only` or `.skip` in committed code
- Keep test suites reasonably flat - avoid excessive `describe` nesting
- Avoid mocking

## When Oxlint + Oxfmt Can't Help

Oxlint + Oxfmt's linter will catch most issues automatically. Focus your attention on:

1. **Business logic correctness** - Oxlint + Oxfmt can't validate your algorithms
2. **Meaningful naming** - Use descriptive names for functions, variables, and types
3. **Architecture decisions** - Component structure, data flow, and API design
4. **Edge cases** - Handle boundary conditions and error states
5. **User experience** - Accessibility, performance, and usability considerations
6. **Documentation** - Add comments for complex logic, but prefer self-documenting code

## Agent skills

Some repository skills are reusable guides written for other projects or
library versions. Treat this file and the linked project docs as authoritative
for ViteSakuga; verify examples against the installed dependencies and nearby
code before applying them. In particular, `.agents/skills/xstate-v5` is a
generic v5 guide while this project currently depends on XState 6 alpha.

Modern Web Guidance lives in `.agents/skills/modern-web-guidance`. Because npm
is forbidden here, run its CLI through pnpm, never `npx`:

```sh
pnpm dlx modern-web-guidance@latest search "<query>"
pnpm dlx modern-web-guidance@latest retrieve "<guide-id>"
pnpm dlx modern-web-guidance@latest legacy-scan src --json
pnpm dlx modern-web-guidance@latest update
```

Browser support is Baseline widely available (the Vite 8 default target), on
Node 26 and Cloudflare Workers, so ES2023 built-ins such as `toSorted()` and
`toReversed()` are allowed without fallbacks.

### Issue tracker

Issues live as GitHub Issues on `ozakione/vitesakuga`. See `docs/agents/issue-tracker.md`.

### Commit signing

All commits must show as Verified on GitHub. Never merge PRs or update PR branches
via `gh`/API (server-side commits are unsigned by design) and never let agent
sandboxes push directly. See `docs/agents/commit-signing.md`.

### Triage labels

Canonical label names: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
