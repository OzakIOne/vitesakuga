# Effect UI DevTools — Agent Reference

The home PoC mounts [`@effect/ui-devtools`](https://ui.effect.website/#devtools)
next to the Effect UI widget: the inspector overlay in the page, and a local
MCP server agents read and control the app through.

## What runs where

- `DevTools.layer({ position, server })` is provided by
  `src/features/effect-ui/home-host.tsx` only when `import.meta.env.DEV` and
  `MODE === "development"`. It feeds the app's `MessageLog`, mounts the overlay
  and connects to the explicit server URL, so no injected `<meta>` tag is
  needed on TanStack-rendered pages.
- `DevToolsVite.plugin({ dispatch: true, port: 4775 })` in `vite.config.ts`
  starts the server beside `vite dev`. `dispatch` lets agents send messages to
  the widget.
- The dev CSP in `nitro.config.ts` allows `http://127.0.0.1:4775` in
  `frame-src` and `connect-src`, plus `ws://127.0.0.1:4775` in `connect-src`,
  and only outside production.
- Development uses Nitro's `node-worker` runner (`nitro.config.ts`): workerd
  duplicated React and Effect UI modules, which broke every SSR route.
- Port 4775 is deliberate: 4774 is the default and the user's `sonar` project
  already runs an Effect UI DevTools server there.

Start it with `pnpm run dev`, which prints:

```text
Effect UI DevTools: http://127.0.0.1:4775
Effect UI DevTools MCP server: http://127.0.0.1:4775/mcp
```

## MCP server

The DSH profile registers the server as `effect-ui-poc`:

```json
{
  "mcpServers": {
    "effect-ui-poc": { "type": "http", "url": "http://127.0.0.1:4775/mcp" }
  }
}
```

Tools: `list_sessions`, `list_instances`, `list_entries`, `count_entries`,
`get_entry`, `get_chain`, `get_state`, `diff_state`, `show_entry`, `resume`,
`set_recording`, `get_message_schema`, `find_instances`, `get_picked`,
`dispatch`, `wait`.

The server only has a session while a page with the layer is open. After a
reload the newest session replaces the old one; `list_sessions` shows whether
a session is `connected` and `controllable`.

A Vite config change restarts the dev server and the DevTools server with it.
The agent client then holds an expired MCP session and answers
`Unknown or expired MCP-Session-Id`; toggling the `effect-ui-poc` server off
and on in DSH reconnects it. Editing app code does not restart the server.

## Sandbox page

The real `/` route server-renders, hydrates and exposes a DevTools session.
`effect-ui-sandbox.html` is an optional playground: it mounts the same
`HomeHost` with demo layers (fixed tags, a demo session, saved searches) and
no TanStack route. Vite serves it from a small middleware in `vite.config.ts`
that bypasses the TanStack Start handler:

```sh
pnpm run dev
open http://localhost:3000/effect-ui-sandbox.html
```

It writes the last requested search to an `<output>` element so push and
replace requests stay visible. The overlay launcher is in the bottom-right
corner; agents can instead use the MCP tools, for example:

- `list_sessions`, then `list_instances` for `/HomePage`
- `get_state` for the Model and props
- `dispatch` with `{ "_tag": "UpdatedSearchQuery", "query": "One Piece" }`,
  then `wait` and `get_state` to see the 500 ms debounce settle

## Without Vite

`effect-ui-devtools --port 4775 --dispatch` runs the same server, for scenarios
the plugin does not cover. The page then needs `DevTools.layer({ server:
"http://127.0.0.1:4775" })` or the plugin's meta tag.
