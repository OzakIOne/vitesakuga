# Testing

## Commands

Use `pnpm` for all project commands:

```sh
pnpm exec vitest run                 # all unit/integration + Sigil Scene e2e tests
pnpm exec vitest run path/to/test.ts # one test file
pnpm run test:sigil                  # Sigil app smoke tests (happy-dom)
pnpm run test:ee:scene               # Sigil Scene full-stack e2e suite (happy-dom + PGlite)
pnpm run test:deployment             # deployment monitor/rollback decisions
pnpm run test                        # Vitest watch mode
pnpm run test:ee                     # Playwright browser-native e2e suite (passkey, convert, upload)
pnpm run test:ee:lightpanda          # Playwright e2e over Lightpanda CDP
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

On **2026-09-15**, `vitest run --maxWorkers=1` passed **611 tests in 62
files**. The latest recorded full Playwright run was **2026-11-02**, with
**60/60 tests** passing via `test:ee` with retries disabled. Both runs predate
the pnpm and Sigil migrations. These are point-in-time results; rerun the
commands after code or dependency changes.

The deployment monitor and rollback command construction are covered by the
focused `test:deployment` check. Its pure decision helpers run without
Cloudflare or Wrangler credentials.

## E2e coverage

End-to-end UI flows are split into two tiers:

- **Sigil `Scene` full-stack suite (`e2e/scene/*.test.ts`, `pnpm run test:ee:scene`)**:
  Runs in Vitest (`happy-dom`) at unit speed via `sigil/test` (`Scene.make`,
  `Scene.renderPage`) wired to real in-process `sigilServerFnImplementations`,
  Effect `Reactivity`, worker-shared PGlite (`e2e/scene/harness.ts`), and an
  in-process Better Auth handler with cookie jar. Covers accessibility
  regressions, auth, comments, account deletion (password & passwordless),
  global shortcuts, mentions & notifications, playlists, SSR rendering, toasts,
  2FA (TOTP & backup codes), votes, and Convert/Upload form UI.
- **Playwright browser-native suite (`e2e/*.spec.ts`, `pnpm run test:ee`)**:
  Kept strictly for flows that require real browser/hardware APIs: WebAuthn CDP
  virtual authenticator (`e2e/passkey.spec.ts`), `mediabunny`/WebCodecs probing
  and download (`e2e/convert.spec.ts`), and `<video>` decoding / `media-chrome`
  thumbnail preview (`e2e/upload.spec.ts`). Use
  `pnpm exec playwright test --config=e2e/playwright.config.ts --list` to
  inspect the discovered Playwright test list without running it.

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
