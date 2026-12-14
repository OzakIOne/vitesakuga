# ADR 0002: Full frontend migration to Sigil

## Status

Accepted. Supersedes [ADR 0001](./0001-effect-ui-home-poc.md).

## Context

ViteSakuga previously ran React 19, TanStack Start, TanStack Router, TanStack Query, TanStack Form, Ark UI v5, and an `@effect/ui` island on `/`. To unify client and server around Effect v4 with fine-grained updates, statechart machines, Schema-typed routing, and Effect RPC server functions, the entire frontend migrated to [`neolectron/sigil`](https://github.com/neolectron/sigil).

## Decision

- **Packages**: `sigil`, `@sigil/jsx`, `@sigil/kit`, `@sigil/style`, `@sigil/vite`, and `@sigil/devtools` are installed via pnpm Git subdirectory dependencies pinned to a `main` commit (`pnpm-workspace.yaml` provides `overrides` and `blockExoticSubdeps: false`).
- **Routing & Views**: All 35 routes live in `src/app/route-defs.ts` and `src/app/pages.tsx`, rendered with `@sigil/jsx` (`tsconfig.json` `jsxImportSource: "@sigil/jsx"`), `sigil/router`, `sigil/machine`, `src/ui/*`, and existing YumCSS design tokens in `src/styles/*`.
- **Server Functions & SSR**: All 59 JSON endpoints are declared as `ServerFn.make` contracts in `src/lib/api/*.ts` and implemented server-side in `src/lib/api/implementations.server.ts` using `createSigilEndpoint` (preserving named access-policy enforcement and client-safe error sanitization) plus `Reactivity` invalidation keys (`src/lib/api/keys.ts`). Multipart uploads run through `POST /api/upload`.
- **Runtime & Deployment**: `src/server.ts` serves `/api/auth/*` (Better Auth via standard Web `Request`/`Response`), `/api/turnstile`, `/api/upload`, `serverFns(...)`, and `renderDocument(...)` over `HttpRouter.toWebHandler`, bridged per-request via `AsyncLocalStorage<Headers>` (`src/lib/server/request-context.ts`). Nitro (`nitro.config.ts` `serverEntry: "./src/server.ts"`) continues building the `cloudflare_module` bundle to `.output/`.
- **Testing**: Frontend integration and SSR tests use `sigil/test` (`Scene.make`, `Scene.renderPage`) in `src/app/sigil.test.ts` alongside the existing backend Vitest and architectural boundary suites.
