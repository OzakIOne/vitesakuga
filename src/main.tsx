/** @jsxImportSource @sigil/jsx */
import "src/styles/app.css";

import { BrowserRuntime } from "@effect/platform-browser";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { Reactivity } from "effect/reactivity";
import { start } from "sigil/dom";
import { ServerFn } from "sigil/fn";
import { EventLog } from "sigil/log";
import { History, Router } from "sigil/router";

import { ColorModeLive } from "./app/color-mode";
import { pages } from "./app/pages";
import { rootRoute } from "./app/route-defs";
import { ToasterLive } from "./app/toaster";

const mountTarget = document.getElementById("app");
if (mountTarget === null) {
  throw new Error('Missing "#app" mount element');
}

const App = Layer.effectDiscard(start(mountTarget)).pipe(
  Layer.provide(Router.layer({ pages, root: rootRoute })),
  Layer.provide([History.layerBrowser, ToasterLive, ColorModeLive]),
  Layer.provide(ServerFn.layerClient),
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(EventLog.layer()),
  Layer.provide(Reactivity.layer),
);

Layer.launch(App).pipe(BrowserRuntime.runMain);
