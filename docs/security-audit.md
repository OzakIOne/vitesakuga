# Security Audit — ViteSakuga

This document preserves findings from the audit performed on 2026-08-21. The
table records a 2026-09-12 review, with selected references checked again on
2026-10-02; this is not a fresh, comprehensive security audit. Verify claims
against the current code before relying on them.

## Status recorded 2026-09-12; selected checks 2026-10-02

| Finding                                            | Status                                  | Current evidence / follow-up                                                                                                                                                                                                                                                                                |
| -------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1 — Unbounded uploads buffered in the Worker      | **Mitigated**                           | Videos use presigned PUTs to the staging namespace and are checked at confirm time. Thumbnails and images remain server-side and are size-limited by `src/lib/posts/posts.schema.ts`. Keep the 200 MiB video and 5/10 MiB thumbnail/image limits covered by tests. `POST /api/upload` rejects a foreign or missing `Origin` (403), a missing or oversized `Content-Length` (411/413, limit derived from the image limits in `src/lib/api/upload-request-guard.ts`), and an anonymous session (401) before parsing the body. |
| H2 — Unvalidated thumbnails                        | **Mitigated**                           | JPEG extension, size, and magic-byte validation are applied before storage; storage forces the thumbnail content type. See `src/lib/posts/file-validation.ts` and `src/lib/storage/storage.adapter.ts`.                                                                                                     |
| H3 — E2E auth bypass reaching a deployment         | **Mitigated by runtime gates**          | The bypass requires `DATABASE_DRIVER=e2e`, non-production `NODE_ENV`, a non-production Vite mode, and a recognized `e2e-test-auth` cookie. The Playwright web server is the only configured e2e environment. Deployment envs do not set the e2e driver. Keep this gate covered by e2e/configuration review. |
| M1 — Bypassable sanitizer                          | **Fixed**                               | `sanitize-html` is used through `src/lib/sanitize.ts`; `src/lib/sanitize.server.ts` registers the server implementation. Regression coverage is in `src/lib/sanitize.test.ts`.                                                                                                                              |
| M2 — Account deletion leaks content or credentials | **Fixed by product decision**           | `src/lib/auth/account.service.ts` anonymizes the user row, removes credentials/sessions and personal playlists, and keeps public posts/comments/votes attributed to `Deleted user`.                                                                                                                          |
| M3 — Dependency advisories                         | **Recheck when dependencies change**    | Runtime-facing dependency upgrades landed, but the audit's dependency counts are historical. Run the repository's current dependency audit rather than copying the old count.                                                                                                                               |
| M4 — Email verification not required               | **Fixed**                               | New accounts must use an approved provider domain and complete a Better Auth email OTP before a session is created. OTPs are hashed, expire after 10 minutes, and allow five attempts. Delivery is configured through Resend.                                                                               |
| M5 — Search wildcard / input amplification         | **Fixed**                               | Search wildcards are escaped and shared limits cap query length, tag count, and tag length (`src/lib/search/search-limits.ts`, `src/lib/posts/posts.schema.ts`, `src/lib/users/users.schema.ts`).                                                                                                           |
| M6 — Comment Markdown/XSS and tracking images      | **Mitigated**                           | Comment input is sanitized at the server schema boundary; the TanStack Markdown renderer keeps raw HTML disabled, filters unsafe link protocols, escapes mention labels, and suppresses images. Rendered Markdown and comments share the `sanitize-html` options in `src/ui/markdown-sanitize.ts`: every link gets `rel="noopener noreferrer nofollow"` and Markdown images accept only `https:` sources (`src/ui/markdown-sanitize.test.ts`). Regression coverage is in `src/components/mentions/CommentContent.browser.test.tsx`, `src/components/mentions/MentionTextarea.browser.test.tsx`, `src/lib/comments/comments.schema.test.ts`, and `src/lib/mentions/markdown.test.ts`. |
| L1 — Spoofable forwarded IP in fallback limiter    | **Accepted with deployment constraint** | Cloudflare's `cf-connecting-ip` takes precedence in deployment; the in-memory fallback is for local/test use and must not be treated as a production distributed limiter.                                                                                                                                   |
| L2 — Local Docker ports exposed on all interfaces  | **Mitigated (checked 2026-10-02)**       | `docker-compose.yml` binds the local service ports to `127.0.0.1`. Preserve loopback binding if the compose configuration changes; default local credentials are not production credentials.                                                                                                                |
| L3 — Non-production CSP allowances                 | **Accepted for development**            | Non-production CSP allows inline scripts and user-supplied HTTPS images for framework and profile-image behavior. Production uses a hash allowlist for scripts.                                                                                                                                             |
| L4 — Orphaned presigned uploads                    | **Fixed**                               | Pending video objects use `videos/_pending/`, are promoted only after validation, and expire through the R2 lifecycle rule in `infra/alchemy.run.ts`.                                                                                                                                                       |
| L5 — Weak password policy                          | **Fixed**                               | Minimum length and character-class checks are enforced server-side in `src/lib/auth/index.ts` through `src/lib/auth/password-policy.ts`.                                                                                                                                                                    |

## Controls recorded at the last review

- Better Auth sessions are fetched with request headers and cookie caching is disabled for session reads.
- Mutating services require authentication and apply ownership or role/permission checks.
- Server-function failures are logged with a debug ID and sanitized by
  `src/lib/server-fn.handler.ts`; database and internal errors are not sent to
  clients verbatim.
- User input is validated with Effect Schema, comments and editable text are
  sanitized, and SQL values are parameterized through Kysely. The post-search
  service uses constrained Kysely `sql` expressions for numeric comparisons;
  this is not an unparameterized raw-SQL surface.
- Cloudflare Turnstile guards the Better Auth email endpoints in production.
  `src/lib/env/defs.ts` rejects a production server env without
  `TURNSTILE_SECRET` and `TURNSTILE_SITEKEY`, so the captcha cannot be
  silently disabled.
- Better Auth `rateLimit.customRules` in `src/lib/auth/index.ts` cap sign-in,
  password change, email OTP verification, and every two-factor verification
  endpoint at 5–10 requests per 60 s. Keys match paths exactly, so
  `src/lib/auth/rate-limit-rules.test.ts` fails when a key names no endpoint.
- Production response headers are defined in `nitro.config.ts`: CSP, HSTS,
  `nosniff`, frame protection, referrer policy, permissions policy, COOP, and
  CORP.
- Storage keys are namespaced by the authenticated user and generated with
  unpredictable UUIDs. Image/video extensions and content types are derived or
  checked server-side.

## Open decisions recorded 2026-09-12

1. Provision and verify the Resend sender domain, API key, and `EMAIL_FROM`
   before the first production deployment. Confirm SPF, DKIM, DMARC, bounce
   handling, and the provider allow-list against product policy.
2. Re-run dependency and infrastructure audits against the versions actually
   installed at release time.
3. Keep local Docker ports bound to loopback when the compose configuration
   changes; use local credentials only for development.
4. Revisit accepted CSP and fallback-rate-limiter tradeoffs if the deployment
   topology changes.
