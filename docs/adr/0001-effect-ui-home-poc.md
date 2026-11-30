# ADR 0001: The home page runs as an Effect UI app

## Status

Accepted for the `foldkit-poc` workspace. The workspace keeps its name, but it
now runs the home widget on Effect UI.

## Context

Foldkit 0.x moved feature work to Effect UI, so the home POC migrated to
`@effect/ui`. The packages are experimental and not on npm: `package.json`
pins the `pkg.pr.new` snapshot at commit `dec1ca9`, with `effect` 4.1.7 and
`@effect/ui-kit` / `@effect/ui-devtools` from the same commit.

Two constraints shape the design:

1. **One document, one Router.** TanStack Start owns the document, history and
   head. `BrowserRouter.layer` claims the document and dies when another
   Router is already there, so the home island cannot run it beside TanStack.
2. **The dev worker needed a Wrangler config.** Nitro's Miniflare dev runner
   only loads `.dev.vars` / `.env` when it finds a Wrangler config. A root
   `wrangler.jsonc` now provides one, so `nub run dev` reports "Using secrets
   defined in .dev.vars" and the server environment loads. Dev SSR of the app
   is still broken app-wide, not just on the home: `/help` fails too with a
   React hooks error inside workerd, so the sandbox remains the inspection
   surface. Production is unaffected.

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

`vitest.effect-ui.config.ts` runs Effect UI tests without the RustFS setup:
a `Story` for draft/emits/subscription keys, `Play` tests that advance
`TestClock` for the 500 ms debounce, and an `ssr` test proving the server
markup is adopted without query misses or refetches. React browser tests cover
the host, navigation, saved-search dialogs and the tag combobox.

### DevTools

In development the host provides `DevTools.layer`; `DevToolsVite.plugin`
starts the inspector and MCP server on port 4775 (4774 serves another
project). DSH registers it as `effect-ui-poc`. The sandbox page
(`effect-ui-sandbox.html`) mounts the same widget with demo layers so the
overlay and MCP can inspect it while the dev worker environment is broken.

## Consequences

- The home exercises Effect UI's components, Router, Query, commands,
  subscription, SSR, hydration, DevTools and test harness.
- React keeps the app shell, the document head, the server functions and
  every route that is not migrated.
- Dev SSR inside workerd is not usable yet (React hooks fail across routes,
  `/help` included); the sandbox is the supported inspection surface, and the
  SSR test covers the rendering/hydration path.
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
