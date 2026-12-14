/// <reference types="@sigil/vite/template" />
import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { EventLog } from "sigil/log";
import { Live, renderDocument, serverFns } from "sigil/server";
import template from "virtual:sigil/template";

import { ColorModeLive } from "./app/color-mode";
import { pages } from "./app/pages";
import { rootRoute } from "./app/route-defs";
import { ToasterLive } from "./app/toaster";
import {
  handleMultipartUpload,
  sigilServerFnImplementations,
} from "./lib/api/implementations.server";
import { auth } from "./lib/auth/instance";
import { redirectTwoFactorOAuthCallback } from "./lib/auth/two-factor-callback-response";
import { envServer } from "./lib/env/server";
import { runWithRequestHeaders } from "./lib/server/request-context";

const PageRoutes = HttpRouter.add("GET", "/*", (request) =>
  renderDocument(request.url, {
    pages,
    root: rootRoute,
    template,
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        Layer.fresh(ToasterLive),
        Layer.fresh(ColorModeLive),
        EventLog.layer(),
      ),
    ),
  ),
);

const AppRoutes = PageRoutes.pipe(
  Layer.provideMerge(
    serverFns(sigilServerFnImplementations, {
      pages,
      root: rootRoute,
    }),
  ),
  Layer.provideMerge(Live.layer()),
  Layer.provideMerge(ToasterLive),
  Layer.provideMerge(ColorModeLive),
  Layer.provideMerge(EventLog.layer()),
);

const createWebHandler = () =>
  HttpRouter.toWebHandler(AppRoutes, {
    disableLogger: true,
  });

let cachedWebHandler: ReturnType<typeof createWebHandler> | undefined;

const getWebHandler = () => {
  if (cachedWebHandler === undefined) {
    cachedWebHandler = createWebHandler();
  }
  return cachedWebHandler;
};

export default {
  fetch: async (request: Request): Promise<Response> => {
    const pathname = new URL(request.url).pathname;

    if (pathname === "/api/turnstile" && request.method === "GET") {
      return Response.json(
        { sitekey: envServer.TURNSTILE_SITEKEY },
        { headers: { "cache-control": "public, max-age=3600" } },
      );
    }

    if (
      pathname.startsWith("/api/auth/") &&
      (request.method === "GET" || request.method === "POST")
    ) {
      return redirectTwoFactorOAuthCallback({
        request,
        response: await auth.handler(request),
      });
    }

    if (pathname === "/api/upload" && request.method === "POST") {
      return runWithRequestHeaders(request.headers, () =>
        handleMultipartUpload({
          allowedOrigin: envServer.VITE_BASE_URL,
          request,
        }),
      );
    }

    return runWithRequestHeaders(request.headers, () =>
      getWebHandler().handler(request),
    );
  },
};
