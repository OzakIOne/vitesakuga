# ADR 0001: Render the home page with Effect UI

## Status

Accepted for the `foldkit-poc` workspace. The workspace keeps its name, but it
now tests Effect UI.

## Context

Foldkit 0.x has moved feature work to Effect UI and keeps receiving critical
bug fixes only. The PoC therefore migrates its home widget from Foldkit to
`@effect/ui`.

The packages are experimental and not published to npm. Nub refuses to add
`foldkit-react` because the package is below its download threshold; Effect UI
is installed from its `pkg.pr.new` snapshot at commit `dec1ca9`, which is why
`package.json` pins a URL instead of a version.

Effect UI requires `strict` and `exactOptionalPropertyTypes`, both already set
in `tsconfig.json`.

## Decision

Keep the `/` route, its metadata, and the popular-tags query in TanStack. Keep
the current React home as the `ClientOnly` fallback so server rendering and
hydration never start Effect UI.

Effect UI owns the client widget. `HomeHost` mounts `HomePage` with
`BrowserHost.mountEffect` inside `Effect.scoped` in `useLayoutEffect`, keeps
the returned root to call `setProps` when the popular tags change, and
interrupts the fiber on cleanup. The mount passes `head: false` so TanStack
keeps the document head, and `onEmit` maps the `RequestedSearch` event to
`navigationForHomeSearch`.

`HomePage` is a single `Html.component`: props carry the popular tags,
the Model holds the query draft, a `searchPending` flag and a revision, and
`update` emits `RequestedSearch` for submitted and debounced searches.
A Subscription keyed on the revision and the query closes the previous
500 ms delay when either changes. Eligible searches replace the current history
entry; Enter and Search submit immediately and push a new entry, matching the
existing React search. Popular tags use native links to `/posts/tags/$tag`.
TanStack keeps URL validation and results.

## Consequences

After client mount, the home widget offers text search and popular-tag links.
Multi-tag filters and saved searches remain on `/posts`. The React fallback
preserves the current home markup in server output and during hydration.

The PoC does not use Effect UI routing, server rendering or hydration for the
widget. In development it mounts the Effect UI DevTools overlay and MCP server
(see `docs/agents/effect-ui-devtools.md`). Effect UI is an experimental
snapshot: updating it means changing the
commit in the `package.json` URL and rerunning the browser tests. The
`effecttsgo` linter reports `experimental-api-usage` warnings for the Effect UI
APIs the widget calls; they are warnings, not failures.

## Alternatives

A separate `/effect-ui` route would leave the existing home unchanged and make
the PoC less visible in this isolated clone. Mounting with `BrowserHost.mount`'s
Layer would keep the tree alive, but its root is not exposed, so a live
popular-tags prop would need a remount. Using Effect UI for SSR would hand the
document head and the route tree to the widget, while the rest of the
application still owns them.
