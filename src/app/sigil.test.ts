// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { ServerFns } from "sigil/fn";
import { Router, RouterView } from "sigil/router";
import { role, Scene } from "sigil/test";
import { EMPTY_USER_CAPABILITIES } from "src/lib/auth/capabilities";
import { describe, expect } from "vitest";

import { ColorModeLive } from "./color-mode";
import { pages } from "./pages";
import { rootRoute } from "./route-defs";
import { ToasterLive } from "./toaster";

const mockServerFnsLayer = Layer.succeed(
  ServerFns,
  ServerFns.of({
    call: (fn) => {
      switch (fn.name) {
        case "getUserSessionContext":
          return Effect.succeed({
            capabilities: EMPTY_USER_CAPABILITIES,
            user: null,
          });
        case "getAllPopularTags":
          return Effect.succeed([
            { count: 12, name: "effects" },
            { count: 8, name: "fighting" },
          ]);
        case "getAllTags":
          return Effect.succeed([
            { id: 1, name: "effects" },
            { id: 2, name: "fighting" },
          ]);
        case "fetchSavedSearches":
          return Effect.succeed([]);
        case "fetchUsers":
          return Effect.succeed([]);
        case "fetchPublicPlaylists":
          return Effect.succeed({
            pagination: {
              hasNextPage: false,
              hasPreviousPage: false,
              page: 0,
              pageSize: 20,
              totalCount: 0,
              totalPages: 0,
            },
            playlists: [],
          });
        default:
          return Effect.succeed(null);
      }
    },
  }),
);

describe("ViteSakuga Sigil app", () => {
  it.effect("renders home page with popular tags and navigation", () =>
    Effect.gen(function* () {
      const scene = yield* Scene.make(RouterView(), {
        layers: [
          mockServerFnsLayer,
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/",
      });

      yield* scene.expect(role("link", { name: "ViteSakuga" })).toBeVisible;
      yield* scene.expect(role("link", { name: "#effects" })).toBeVisible;
      yield* scene.expect(role("link", { name: "Login" })).toBeVisible;
    }),
  );

  it.effect("redirects anonymous visitor from /account to /login", () =>
    Effect.gen(function* () {
      const scene = yield* Scene.make(RouterView(), {
        layers: [
          mockServerFnsLayer,
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/account",
      });

      yield* scene.expectUrl("/login?redirect=%2Faccount");
    }),
  );

  it.effect("server-renders the wiki index page with status 200", () =>
    Effect.gen(function* () {
      const result = yield* Scene.renderPage(
        "/wiki",
        { pages, root: rootRoute },
        {
          layers: [mockServerFnsLayer, ToasterLive, ColorModeLive],
        },
      );

      expect(result.status).toBe(200);
      expect(result.html).toContain("ViteSakuga");
    }),
  );
});
