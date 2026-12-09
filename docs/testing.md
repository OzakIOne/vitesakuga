# Testing

## Commands

Use `pnpm` for all project commands:

```sh
pnpm exec vitest run                 # all unit/integration tests
pnpm exec vitest run path/to/test.ts # one test file
pnpm run test:effect-ui              # Effect UI Story/HtmlScene/HtmlPlay/SSR tests
pnpm run test:deployment             # deployment monitor/rollback decisions
pnpm run test                        # Vitest watch mode
pnpm run test:browser                # Browser Mode component tests
pnpm run test:ee                     # Playwright e2e suite
```

Vitest is configured with a maximum of four workers in `vitest.config.ts`. The
service-test harness uses real PGlite and RustFS layers where practical. E2e
runs use the Playwright web server on port 3100 with the isolated
`postgres-e2e` service and RustFS. `postgres-e2e` uses its own `e2e_pgdata`
volume and test-only credentials, so it does not rely on ignored `.env.test` or
reuse the development database. It binds to port 15432 by default
(`VITESAKUGA_E2E_POSTGRES_PORT` overrides it); the development `postgres` service
keeps its default on port 5432. The E2E setup reuses a responding RustFS on port
9000 and otherwise starts it with Docker Compose. The suites are separate from
Vitest. The local server uses Nitro's `node-server` preset and disables the
Turnstile requirement so the browser tests exercise the same authentication
path as the test server.

Pages are server-rendered, so elements are visible about a second before React
hydrates them, and clicks, fills or file selections made earlier are dropped.
Before interacting, call `waitForHydration(locator)` from
`e2e/wait-for-hydration.ts` on a control the test is about to use. It waits until
React has attached its props to that element. Older specs still wait for
`networkidle` instead, which also covers their data loading.

## Last recorded verification

On **2026-09-15**, `nub exec vitest run --maxWorkers=1` passed **611 tests in
62 files**. Browser Mode passed **88 tests in 14 files** with
`nub run test:browser` (**699 Vitest tests total**). The latest recorded full
Playwright run was **2026-11-02**, with **60/60 tests** passing via
`nub run test:ee` with retries disabled. These are point-in-time results; rerun the commands after
code or dependency changes.

The deployment monitor and rollback command construction are covered by the
focused `test:deployment` check. Its pure decision helpers run without
Cloudflare or Wrangler credentials.

## Browser Mode

Component tests that exercise the real browser DOM use Vitest Browser Mode with
Chromium and `vitest-browser-react`. They use the `*.browser.test.tsx` suffix
and run separately with `pnpm run test:browser`; the regular Vitest command
continues to cover Node, service, and hook tests.

Browser Mode is intended for component behavior and browser APIs, not as a
replacement for the Playwright end-to-end suite. Tests that only need React
hook state or server behavior should remain in the Node project.

The recorded e2e coverage includes authentication, comments, conversion,
account deletion, accessibility regressions, hydration, mentions, passkeys,
playlists, shortcuts, toasts, 2FA, uploads, and votes. Use
`pnpm exec playwright test --config=e2e/playwright.config.ts --list` to inspect
the current discovered test list without running it.

## Test conventions

- Prefer real PGlite/RustFS behavior over mocks for service and storage tests.
- Assert tagged Effect failures using `_tag` and relevant fields.
- Keep test fixtures deterministic and close database/storage resources in
  cleanup hooks.
- Keep e2e setup failures visible; do not convert an unavailable local service
  into a passing or silently skipped test.
- Lifecycle tests should cover concurrent operation claims, terminal replay,
  fingerprint conflicts, fences, crash/reconciliation states, durable delete
  tombstones, and optimistic `posts.version` conflicts. PGlite proves
  transactional logic; use isolated PostgreSQL plus RustFS for
  connection/concurrency and storage-order guarantees.
- Mutation tests must verify that a retry reuses the same operation key, does
  not increment a post version twice, does not duplicate revisions or edit
  applications, and does not repeat post-approval side effects after a
  terminal replay.
