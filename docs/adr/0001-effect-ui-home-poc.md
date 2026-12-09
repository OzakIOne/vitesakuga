# ADR 0001: The home page runs as an Effect UI app

## Status

Accepted and merged onto `master` from `foldkit-poc`. The home page now runs on
Effect UI as the starting point for shifting the app from React to Effect UI.

## Context

Foldkit 0.x moved feature work to Effect UI, so the home POC migrated to
`@effect/ui`. The packages are experimental and not on npm: `package.json`
pins the `pkg.pr.new` snapshot at commit `dec1ca9`, with `effect` 4.1.7 and
`@effect/ui-kit` / `@effect/ui-devtools` from the same commit.

Two constraints shape the design:

1. **One document, one Router.** TanStack Start owns the document, history and
   head. `BrowserRouter.layer` claims the document and dies when another
   Router is already there, so the home island cannot run it beside TanStack.
2. **Dev SSR does not run in workerd.** Nitro's Miniflare dev runner ends up
   with two module graphs for React and Effect UI: React hooks fail with a
   null dispatcher (any route, `/help` included) and Effect UI rejects its own
   builders across copies. `nitro.config.ts` therefore sets
   `devServer: { runner: "node-worker" }`; production still builds and deploys
   the `cloudflare_module` preset.

## Decision

### App shape

The home is an Effect UI `Html.component` (`src/features/effect-ui/home.ts`)
mounted by a React host (`src/features/effect-ui/home-host.tsx`):

- `HomeDef` owns the Model (query draft, debounce revision, dialogs, selected
  tags), `update`, `subscriptions` and the view.
- `routes.ts` declares `AppRoute` as a `Route.union` with `Home` (`/`).
- The host builds `Router.make({ routes: AppRoute, history })` over a
  `window.history` adapter instead of `BrowserRouter`, because TanStack owns
  the document. The island only mounts on `/`, so the initial URL always
  parses; links to unmigrated routes leave the island and are TanStack's.
- Navigation out of the island is event-driven: `RequestedSearch`,
  `RequestedTag`, `RequestedTagFilter` and `RequestedSavedSearch` become
  TanStack `navigate` calls. The host maps them in `src/routes/index.tsx`.
- The home route declares an optional `q`, so `/?q=action` seeds the search
  draft and route changes delivered by `Router.subscription` keep it in step.
  URL state for search results stays in TanStack (`/posts?...`) until that
  page migrates; the home's debounce navigates there after 500 ms, as the
  React home does.

### Data

`home-data.ts` declares `Query.Service`s: `PopularTags`, `AllTags`, `Session`
(capability projection of `getUserSessionContext`) and `SavedSearches`.
`home-commands.ts` declares `SaveSearch` and `DeleteSavedSearch` as
`Command.Service`s that invalidate `SavedSearchesTag`.
`home-data-layer.ts` implements both against the existing TanStack server
functions, so the same layer fetches in-process during SSR and over RPC on
the client. The `SavedSearches` query is disabled (`args` returns `undefined`)
while the session is anonymous.

### UI

The search field, buttons and tag combobox come from `@effect/ui-kit`.
Saved-search dialogs are native `<dialog>` elements driven by the Model and
use kit `Input` / `Button` inside. Signed-out visitors get a login link; a
session without mutation rights only sees saved searches.

### Server rendering

`src/routes/index.tsx` loads a server function (`home-render.fn.ts`) that runs
`HtmlServer.renderToHtml` with `Router.static({ routes: AppRoute, url: "/" })`
and the data layers. The loader returns the markup and
`HtmlServer.serializeState(state)`; React renders the markup through
`dangerouslySetInnerHTML`, and the host adopts it with
`HtmlHydrate.hydrateEffect` instead of mounting a second tree. `head: false`
keeps TanStack as the head owner. A delayed teardown timer keeps React
StrictMode's replay from interrupting the live root.

### Tests

`vitest.effect-ui.config.ts` runs Effect UI tests without browser or RustFS setup:
a `Story` for draft/emits/subscription keys, `HtmlScene` tests for view rendering,
URL seeding, saved-search dialogs, tag links and access controls, `HtmlPlay` tests
that drive the combobox and advance `TestClock` for the 500 ms debounce and unmount
cancellation, route-mapping checks, and an `ssr` test proving the server markup is
adopted without query misses or refetches.

### DevTools

In development the host provides `DevTools.layer` with the explicit server URL
(no injected meta tag is needed), and `DevToolsVite.plugin` starts the
inspector and MCP server on port 4775 (4774 serves another project). The dev
CSP allows `http://127.0.0.1:4775` for the overlay frame and
`ws://127.0.0.1:4775` for its log socket. DSH registers it as
`effect-ui-poc`, and the real `/` page is inspectable; the sandbox page stays
as a demo-data playground.

## Consequences

- The home exercises Effect UI's components, Router, Query, commands,
  subscription, SSR, hydration, DevTools and test harness.
- React keeps the app shell, the document head, the server functions and
  every route that is not migrated.
- Dev SSR runs on Nitro's Node worker instead of workerd, so Cloudflare
  bindings are absent in development; the app's dev fallbacks cover them.
  Production keeps the worker runtime, and `pnpm run build` covers it.
- Effect UI is an experimental snapshot: updating it means changing the
  commit in every `package.json` URL and rerunning the tests.

## Alternatives

- A second `BrowserRouter` in the island: dies on mount, and would steal
  TanStack's click and history handling.
- Replacing the whole document with an Effect UI entry: would require
  rebuilding the app shell and every route. That is the follow-up migration,
  not this PoC.
- Keeping tags as props and skipping Query/SSR: smaller, but leaves the
  framework's data and hydration model untested.
