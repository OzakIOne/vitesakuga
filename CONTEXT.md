# Domain Glossary

Terms used consistently across the codebase. Update this file when new concepts emerge during development.

## Core Entities

**Post** — A video or ordered image-gallery upload with title, description, source URL, tags, related-post reference, and media stored in R2. Images are recorded in `post_images`; the first image supplies the gallery thumbnail. Owned by a User.

**Tag** — A label attached to Posts via the `post_tags` junction table. Has a unique name and a creation timestamp. Tags are resolved by name on upload (upsert).

**Comment** — A text response on a Post, owned by a User. Created with sanitized content.

**Playlist** — A user-curated, ordered collection of Posts. Stored in the `playlists` table (title, description, public flag) with the `playlist_posts` junction table for membership and ordering. Owned by a User. Summary metadata (`postCount` + cover `thumbnailKey`) is projected through `src/lib/playlists/playlist-summary.ts` for both Playlist views and `UsersService`. All membership mutations serialize on a `playlists` row `FOR UPDATE` lock. Client management runs through `usePlaylistManager` (`src/lib/playlists/use-playlist-manager.ts`), which exposes an opaque `PlaylistPostsTableHandle` and structurally gates drag-and-drop reordering until all pages are loaded (`canReorder`).

**Post Vote** — A like or dislike on a Post by a User. Stored in the `post_votes` table (one vote per user/post; setting a vote replaces the previous one). Rendered as `PostVoteButtons` in post views.

**User** — An account with email/password auth (Better Auth). Owns Posts and Comments. Has profile fields (name, image).

## Upload Path

Uploads are two-phase: videos go **direct-to-R2 via presigned PUTs** (bytes never transit the Worker), then the form confirm promotes them.

**Presigned Upload** — `createVideoUploadUrl` server fn mints a 15-min presigned PUT scoped to `videos/_pending/{userId}/{uuid}.{ext}` with a server-pinned Content-Type. The browser PUTs the file, then hands the staging key to `uploadPost`. Inside `LifecycleService.commitPostMedia` (new post) or `LifecycleService.replaceVideo` (replacement), staged objects are verified through `src/lib/lifecycle/staged-video.ts` and `upload-policy.ts`, copied to their final `media/video/…` key pinned to the verified ETag before any DB write, rolled back on commit failure, and discarded only after commit.

**Staging Namespace & GC** — Unconfirmed direct video uploads use `videos/_pending/`; the R2 lifecycle rule in `infra/alchemy.run.ts` expires staged objects after 48 hours. Durable media-operation and media-object rows track accepted work and reconcile uncertain outcomes, so bucket expiry is not the source of truth for operation state.

**Managed Media Protocol** — `LifecycleService` owns managed media writes, staged-video copies, replacement/restore commits, fenced deletion (`deleteManagedKeys`), and non-terminal reconciliation (`reconcileNonTerminal`, invoked by `VideosService.gcRun`). Every idempotent media mutation enters through `LifecycleService.runOperation`, which fingerprints the request, claims the user-scoped operation key, replays a terminal result decoded by its per-kind schema (an undecodable or missing result fails with `OperationReplayError`), and hands `run` a bound `operation` whose `finish(trx, result)` completes it inside the caller's transaction. Internal state-machine transitions and their types stay private inside `src/lib/lifecycle/lifecycle.service.ts`; callers never query `media_objects` directly. Optimistic Post version CAS (`applyPostPatchInTransaction`, `PostVersionConflictError`) lives in `src/lib/posts/post-patch.ts` and is shared by `PostsService.update`, `PostEditsService.approve`, and `LifecycleService` video swaps.

**Thumbnail Validation** — Thumbnails transit the Worker and are validated server-side inside `PostsService.upload` (after schema decoding): `.jpe?g` extension + ≤5 MB + JPEG magic bytes (`file-validation.ts`); stored Content-Type forced to `image/jpeg`.

**Upload Processor** — Pure functions in `upload.processor.ts` for client-side video work: `analyzeVideo` (mediainfo.js metadata extraction), `generateThumbnails` (mediabunny frame extraction), `generateAutoThumbnails` (5 evenly-spaced frames), `buildFormData` (values → FormData).

**Video Processing** — Client-side hook (`useVideoProcessing`) that owns the MediaInfo WASM lifecycle, video file selection, preview URL, thumbnail generation/capture, and frame rate state. Returns `{ videoFile, previewUrl, frameRate, thumbnails, selectedThumbnailIndex, videoMetadata, selectFile, captureFrame, selectThumbnail, clearFile }`.

**Upload Form Coordination** — `useUploadForm` composes the draft, media selection, and submission lifecycle so media snapshots, direct video PUT cancellation, image-dimension preparation, and the operation key stay aligned. `use-upload-media.ts` owns the selected post kind, ordered image files and errors, image preview URLs, and a selection version. Changing kind, files, order, or thumbnail cancels pending upload work; switching kind keeps both media selections available. Image object URLs are released when files leave the selection and when the coordinator unmounts.

**Upload Draft** — Client-side persistence of incomplete upload form data via TanStack DB localStorage collection in `src/lib/db/collections.ts`. Hook: `useUploadDraft` in `src/lib/upload/useUploadDraft.ts` with `{ draft, isLoaded, persist, clear }`.

**Upload Form** — Hook: `useUploadForm` in `src/lib/upload/useUploadForm.ts`. Composes `useUploadDraft`, `use-upload-media.ts`, form validation, media preparation, direct-to-R2 video PUTs, and FormData submission. Image and video fields are cleared when the form prepares the other media kind, so a prior selection cannot leak into the next request.

**Video Metadata** — Technical metadata extracted from video files (codec, resolution, frame rate, duration, bitrate, etc.). Parsed via `VideoMetadataSchema` (Effect Schema).

## Post Detail

**Post Detail** — The full post view combining post metadata and media (video or ordered image gallery), user info, tags, comments, votes, edit suggestions/history, and related-post navigation. Server reads (`search`, `fetchDetail`, `fetchSeriesHub`, `fetchRandomPost`, `fetchDetailVersion`, `getByTag`) live in `PostsReadService` (`src/lib/posts/posts-read.service.ts`), decoupled from `PostsService` writes (`upload`, `createVideoUploadUrl`, `update`) and the shared versioned-patch helper (`src/lib/posts/post-patch.ts`).

**Related Post** — An optional reference from one Post to another. Stored as `relatedPostId` integer on the posts table.

**Series Hub** — A read-only archive for posts sharing the same `animeTitle`. Episode posts are grouped by season and episode; manga posts are grouped by volume and chapter. Posts with missing or conflicting sequence metadata remain visible in a metadata-review section instead of being silently excluded.

**Series Metadata Status** — `complete` posts can participate in episode/chapter grouping and sequence navigation; `incomplete` posts are missing sequence fields; `conflicting` posts contain incompatible episode/chapter/movie fields. Classification lives in `src/lib/posts/series-hubs.ts`.

## Auth

**Session.** Better Auth stores session and user data through its Kysely adapter over `authKysely` (see `src/lib/db/kysely.ts`). Sign-up and session writes use that adapter's transaction. `SessionService` in `src/lib/auth/session.effect.ts` provides `getSession()`, `getUser()`, `getClientSession()`, `requireUser(message)`, `getActor()`, `requireActor(message)`, and `requireReadActor(message)`. `getClientSession()` returns the user and policy-derived capabilities from one session read. `requireActor` refuses unknown roles and suspended accounts. `requireReadActor` allows suspended accounts to read. `makeAuth` is a side-effect-free factory in `src/lib/auth/index.ts`; `src/lib/auth/instance.ts` creates the process-wide singleton, which starts Better Auth's Kysely schema validation asynchronously during auth-context initialization.

Better Auth 1.7.14 sets `freshAge` to one day by default. The app keeps that setting and derives each actor's `signedInAt` from `session.createdAt`. High-risk admin operations call `requireRecentSignIn({ actor })` from `src/lib/auth/policy.ts`, which runs the `recent-sign-in` policy. It accepts the inclusive 15-minute boundary and otherwise returns `ReauthenticationRequiredError`. The app reads the user row on each request because it disables the cookie cache. A suspension therefore applies to the next request.

**Sign-in Completion** — Password login, email verification, and both manual and conditional passkey sign-in share `useSignInCompletion` (`src/lib/auth/use-sign-in-completion.ts`). It stores the allowlisted return path for a 2FA challenge; after a completed sign-in it clears that value, invalidates the cached user session, then navigates. Stale admin-action feedback signs out and returns through `/login` with the current path and search sanitized by the allowlist. Allowlisted admin pages, including their subroutes, are restored after sign-in; other paths fall back to `/`. Signup keeps its separate verified-email gate.

**Ownership Guard** — Pattern for checking that the authenticated actor owns a resource, or holds a staff permission over it, before a mutation. Services take the actor from `SessionService.requireActor` and call `authorizeOwned({ actor, resource, selectOwnerId, own, any, notFound, forbidden })` from `src/lib/auth/policy.ts`, passing the not-found and forbidden error values: it fails with `notFound` when the row is absent, then runs `Access.any(own, any)` — the `own` policy allows the row's owner when the `own` permission holds, the `any` policy allows anyone holding the `any` permission — and maps a denial to `forbidden`. It returns the owned row. Used by `PostsService.update`, the comment edit and delete operations, and every playlist mutation (`own: "playlists:edit-own"`, with no staff override). Vote set/remove needs no explicit guard — ownership is enforced structurally by scoping queries to the authenticated user.

**Authorization.** `src/lib/auth/capabilities.ts` owns the permission catalog and client capability helpers. `src/lib/auth/policy.ts` defines each role's explicit grants, the `AuthorizedActorSchema` that `SessionService` decodes, and the app's `Access` toolkit. Services call `authorize({ actor, permission })` or `authorizeOwned(...)`; they do not compare role labels or ranks. Each call runs the policy named after its permission as the actor. The toolkit in `src/lib/auth/access-policy.ts` is vendored from neolectron/slayers `@slayers/policy`: `make` builds a `CurrentActor` service with `policy`, `policyEffect`, `named`, `any`, `not`, `denyAs` and `withPolicy`; every policy runs in a `Policy.<name>` span annotated `policy.decision` (`allow`, `deny`, `error`), and denies with the client-safe `ForbiddenError`. `audit` lists the policies an effect evaluated, and `enforce(operation)` turns a success that evaluated none into a `PolicyNotEvaluated` defect; server functions run under it (see **Server Function**). `src/lib/authorization-boundary.test.ts` checks services, routes, components, and features for policy bypasses. `roleOf` decodes a role label for display. Role assignment and storage cleanup check permissions before `requireRecentSignIn({ actor })`. Staff suspension and restoration lock the target, check `users:suspend-staff`, then check sign-in freshness. Freshness checks use `actor.signedInAt` and the inclusive 15-minute window.

**Client Capabilities.** The root loader calls `getUserSessionContext`. It returns the user and `UserCapabilities` from one `SessionService.getClientSession()` read. Capabilities contain the actor id, permissions, mutation-actor status, and suspension state and reason. Signed-out, unknown-role, and suspended accounts receive no permissions. The root provides capabilities through `CapabilitiesProvider`. Components call `useCapabilities().can(permission)` or `.canOnOwned({ ownerId, own, any })` to hide actions and tabs. These checks affect presentation only. Server mutations still enforce policy. `roleOf` remains display-only, and learning progress does not grant permission.

**Account Moderation History.** `account_moderation_events` is append-only history for role changes, suspensions, and restorations. Transactional account-state transitions (role change, suspension, restoration, anonymization) and last-admin `FOR UPDATE` continuity locking live in `src/lib/auth/account-governance.ts`; self-service password status and account deletion live in `AccountService` (`src/lib/auth/account.service.ts`). Each event is inserted in the same transaction as its state change; no-op or failed changes add no event. Role assignment accepts an optional reason; promotion approval records `promotion`; restoration retains the original suspension reason before `user.suspendedReason` is cleared. `actorUserId` and `targetUserId` are nullable FKs with `ON DELETE SET NULL`; account deletion anonymizes the user row, preserving both links. A physical user-row deletion clears only that reference and never deletes the event. Only admins (`audit:view`) can read the latest 50 events, optionally filtered by target user.

**Account Suspension.** A moderator or admin (`users:suspend`) suspends an account with a required reason in `user.suspendedAt` and `user.suspendedReason`. Suspended accounts can read and sign in, but `requireActor` rejects app mutations with `AccountSuspendedError` and its reason. The root layout shows one suspension notice, and capabilities hide or disable mutation controls. Better Auth also blocks changes to name, image, username, and display username. Password changes, passkeys, 2FA, sign-in, sign-out, and session management remain available. Account deletion remains blocked because its service requires an active actor. Only admins (`users:suspend-staff`) can suspend or restore moderators and admins. Staff suspension and restoration require a sign-in no more than 15 minutes old. Users cannot suspend themselves. Suspended admins do not count as active admins, so they cannot suspend the last active admin. Restoration clears both suspension fields.

## Search & Pagination

**Post Search** — Server-side filtering by text, included and excluded tags, date range, sort order, discovery view, and numeric image/video dimensions or like count. Returns paginated posts (with vote counts) plus popular tags. Count, page rows and popular tags all derive from one scope of predicates in `src/lib/posts/post-page-query.ts`; ordering is per view and applies only to the rows. See the supported query syntax in [`docs/features.md`](docs/features.md).

**Popular Tags** — Aggregation query: top-10 tags by tagged-post count among a filtered post set. Centralized in `fetchPopularTagsForPosts(db, predicates)` (`src/lib/tags/tags.utils.ts`); `fetchPostPage` (`src/lib/posts/post-page-query.ts`) passes it each listing's own scope (post search, by-tag page, user profiles), so popular tags always match the rows. Post search computes them only for the chronological view. `TagsService.popular` deliberately builds its own leftJoin variant so zero-count tags appear.

**Pagination** — Offset-based pagination computed by `computePagination(totalCount, { page, pageSize })`. Returns `{ currentPage, totalPages, hasMore, hasPrevious, offset, limit, total }`.

## Video Conversion

**Convert Machine** — XState state machine for client-side video format conversion using mediabunny. States: idle → file selected → probed → output selected → converting → done/error. Supports passthrough (copy) and transcode modes.

**Output Format** — Conversion target: container (mp4/webm/mkv), optional video/audio codecs, optional custom bitrates. Passthrough options skip re-encoding when input codec is compatible.

## Infrastructure

**R2** — Cloudflare R2 (S3-compatible) object storage for video and thumbnail files. Accessed via AWS SDK S3Client through `storage.adapter.ts`. Local dev and e2e tests use rustfs (S3-compatible) via the `makeRustFSStorageLayer()` configuration of the same adapter instead.

**Neon** — Serverless PostgreSQL database. Accessed only through Kysely: `NeonTransactionDialect` runs queries over the Neon HTTP driver and opens a dedicated WebSocket connection per interactive transaction. Local dev (`DATABASE_DRIVER=local`) uses a `pg` Pool against Docker Postgres instead. App queries go through Kysely; Drizzle supplies schema definitions, drizzle-kit, the test/e2e migrators and the dev seed script.

**Kysely Schema** — The Kysely `DB` type (`src/lib/db/kysely.ts`) is derived from the Drizzle tables in `src/lib/db/schema/` by `src/lib/db/kysely-schema.ts`, so each Drizzle table definition is the single source for both query builders. Drizzle keys equal database column names.

**PGlite** — In-memory PostgreSQL for tests. Custom Kysely dialect. Used in `makeServiceTestLayer` to build test layers with real DB queries.

**Effect Layer** — Dependency injection pattern used by all domain services. Base layer: KyselyDB + StorageLive + logging + tracing. Auth layer adds AuthService + RequestHeadersService. Service layers compose on top.

## Deployment

Stage env files (`.env` for dev, `.env.production` for prod) provide secrets and
local overrides. The shared stage map in `src/lib/env/stage-config.ts` derives
bucket names, domains, CORS, Worker storage bindings, and deployable client URLs
for both Alchemy and Vite. Client `VITE_*` vars are baked into the bundle at
build time, so each stage still needs its own build script. The public Turnstile
sitekey is the runtime exception: Alchemy binds it to the Worker and
`/api/turnstile` serves it to the auth forms. Build scripts set
`APP_ENV` (which env file Varlock loads: `development`→`.env`, `test`→`.env.test`,
`production`→`.env.production`) and `NODE_ENV` (React runtime) independently —
Varlock keys its env-file mode off `APP_ENV`, not `NODE_ENV`.

**Build scripts:**

- **Dev** (`sakuga-dev.ozaki.one`): `pnpm run infra:deploy` — builds automatically via `pnpm run build:dev` (`APP_ENV=development NODE_ENV=production vite build --mode development` → Varlock loads `.env` while React runs in production), then deploys.
- **Prod** (`sakuga.ozaki.one`): `pnpm run infra:deploy:prod` — builds automatically via `pnpm run build` (`APP_ENV=production NODE_ENV=production vite build --mode production` → `.env.production`), then deploys.

The deploy scripts (`infra:deploy`, `infra:deploy:prod`) build the correct stage first, then run `scripts/check-prod-build.mjs`, which refuses to upload a bundle whose SSR chunks were compiled with the React dev JSX runtime — that only happens with `NODE_ENV=development vite build`, which 500s every page on Cloudflare (`TypeError: jsxDEV is not a function`, surfaced as `{"status":500,"unhandled":true,"message":"HTTPError"}`). The build scripts make that poisoning impossible; the guard is belt-and-braces for direct `alchemy deploy` invocations.

See [docs/build-environment.md](./docs/build-environment.md) for the full explanation of `NODE_ENV` vs `--mode` and what each impacts.

## Storage

**StorageModule** — Effect service wrapping video, thumbnail, and gallery-image storage in `src/lib/storage/storage.module.ts`. It supports lifecycle-reserved image/thumbnail writes, presigned deterministic video staging, ETag-pinned video copies, and read-only key listing for admin audits. `StorageLive` uses Cloudflare R2; the same S3-protocol adapter targets local RustFS in dev/tests. Durable operation/object ownership and deletion fences live in `src/lib/lifecycle/`; see [`docs/database-conventions.md`](docs/database-conventions.md) for those guarantees.

## Pagination

**Pagination** — Offset-based pagination computed by `computePagination(totalCount, { page, pageSize })` in `src/lib/pagination/pagination.ts`. Returns `{ currentPage, totalPages, hasMore, hasPrevious, offset, limit, total }`. Page is 0-indexed internally; `currentPage` is 1-indexed for display.

## Community Activity

**Community Activity** — The module that decides what a committed domain fact earns and who is notified. Domain services (posts upload, votes, comments, post-edit decisions, promotions) report facts to `CommunityActivityService`: `record` applies points and notifications after the domain change commits, and `recordInTransaction` writes a comment's mention rows inside the comment's own transaction. Points and notifications are best-effort, so a failure there never fails the action that produced it.

## Conventions

**Server Function** — TanStack Start `createServerFn` with input validator and handler. Server functions are embedded at the bottom of `*.service.ts` files (not separate `.fn.ts` files). The `.handler(...)` is `createEndpointHandler({ service, operation, access, layer, base })` (`src/lib/server-endpoint.ts`), which wraps `createHandler` to bridge a service operation to an async server function. Every operation is exposed this way, with no adapter lambdas: an operation whose wire input differs takes the validated input object itself. Service classes have no static accessors; `src/lib/service-endpoint-boundary.test.ts` enforces both. Every endpoint declares `access`: `"public"` (open to anyone, signed in or not; may personalize for a viewer) or `"policy"`. `createEndpointHandler` runs a `"policy"` operation under `enforce`, so a success that evaluated no named policy becomes a `PolicyNotEvaluated` defect and the client gets the generic debug-ID error. Operations that only touch the caller's own rows (votes, saved searches, notifications, tag follows, account, comment/report/playlist creation) declare it with `authorizeOwnData({ ownerId })`, which returns the id to scope queries with; rules combining permissions with resource facts use `authorizeRule({ actor, name, allows, forbiddenMessage })`.

**Fn Context** — The one way client code reaches injectable domain server functions. `src/lib/server-fns.context.tsx` holds type-only imports from `*.service.ts`, the `ServerFns` map, `ServerFnsProvider`, and per-domain selector hooks (`useCommentsFns`, `useModerationFns`, `usePlaylistsFns`, `usePostEditsFns`, `usePostsFns`, `useVotesFns`). `src/lib/server-fns.defaults.ts` provides the runtime defaults (`defaultServerFns`) mounted once in `src/routes/__root.tsx`. Browser tests pass partial domain fakes through `<ServerFnsProvider value={{ ... }}>` instead of `vi.mock`-ing services. `src/lib/service-import-boundary.test.ts` fails when `server-fns.context.tsx`, `*.queries.ts`, `src/components/`, `src/features/`, or `src/lib/upload/` imports a `*.service` module at runtime.

**Query Options** — Each domain's `*.queries.ts` holds only its TanStack Query key factories, with no service import. Its `queryOptions` factories live in `*.query-options.ts`, which may import server functions because route loaders use them; a factory that a hook is tested through takes its fetcher from `useXFns()` (for example `votesQueryOptions(postId, fetchPostVotes)`). Every cache effect of a mutation, including effects on other domains' keys, lives in the domain's `*.hooks.ts`; components and routes only call hooks. `src/lib/query-cache-boundary.test.ts` fails on a literal `queryKey: [` or a QueryClient write in `src/components` or `src/routes`.

**Mutation Feedback** — Client-side feedback module in `src/lib/mutations/mutation-feedback.ts`. `useMutationWithFeedback` wraps `useMutation` with success/error toasts and message fallback; `toastSuccess`/`toastError`/`errorMessage` serve the specialized cases (retry actions). Single place for mutation toasts and error message derivation.

**Tagged Errors** — Effect `Schema.TaggedError` classes in `errors.ts` (schema-backed, serializable). Pattern: `{ readonly message: string }` plus domain-specific fields. Used for typed error handling in Effect programs, with precise error unions in service interfaces. A tagged error is client-safe only when its class passes `clientSafeAnnotations` (from `src/lib/client-safe-error.ts`) as the third argument to `Schema.TaggedError`; the server-function boundary passes those errors through unchanged and sanitizes every other failure.
