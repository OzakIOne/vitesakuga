# ADR 0001: Embed Foldkit on the home page

## Status

Accepted for the `foldkit-poc` workspace.

## Context

This workspace clones `master` to test Foldkit in the existing React and TanStack Start application. The home page is the smallest visible slice. A separate `/foldkit` route would hide the replacement behind a new URL.

`nub add foldkit-react@0.8.0` was refused because the package is below Nub's download threshold. Foldkit's core runtime already provides the APIs needed for an embedded widget.

## Decision

Keep the `/` route, its metadata, and the popular-tags query in TanStack. Keep the current React home as the `ClientOnly` fallback so server rendering and hydration do not start Foldkit.

Build the client widget with `Runtime.makeElement` and `Runtime.embed`. React owns the host element, and Foldkit owns its descendants. Give the host a stable `id`, which Foldkit requires for model preservation. Start and dispose the runtime in `useLayoutEffect` so cleanup runs before React removes the host. Keep the program instance in a ref so Strict Mode's effect replay waits for the previous runtime to stop before starting it again. Subscribe to Foldkit's outbound navigation Port and send refreshed tags through an inbound Port. Unsubscribe and dispose the runtime during cleanup.

Foldkit owns the query draft, an `Idle`/`Debouncing` search state with a revision, and the popular tags. A model-dependent Subscription projects the query and state; changing either closes the old scope, interrupts its pending sleep, and starts a fresh 500 ms delay. Unrelated model updates keep the delay alive. Eligible searches replace the current history entry. Enter and Search submit immediately and push a new entry, matching the existing React search. `navigationForHomeIntent` maps search requests to `/posts`. Popular tags use native links to `/posts/tags/$tag`. TanStack keeps URL validation and results.

## Consequences

After client mount, the home widget offers text search and popular-tag links. Multi-tag filters and saved searches remain on `/posts`. The React fallback preserves the current home markup in server output and during hydration.

The PoC does not use Foldkit routing, Foldkit application hydration, the React adapter package, or the optional Vite model-preservation plugin. Foldkit can log a development warning when the plugin is absent. The widget still works without it.

## Alternatives

A separate `/foldkit` route would leave the existing home unchanged and make the PoC less visible in this isolated clone. The React adapter would add a package that Nub declined, so this PoC uses the core runtime instead.
