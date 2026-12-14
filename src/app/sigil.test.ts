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

const makeMockServerFns = (options?: { readonly authenticated?: boolean }) =>
  Layer.succeed(
    ServerFns,
    ServerFns.of({
      call: (fn) => {
        switch (fn.name) {
          case "getUserSessionContext":
            return Effect.succeed(
              options?.authenticated
                ? {
                    capabilities: {
                      actorId: "user-1",
                      hasMutationActor: true,
                      permissions: ["posts:create", "playlists:edit-own"],
                      suspended: false,
                      suspensionReason: null,
                    },
                    user: {
                      email: "animator@example.com",
                      id: "user-1",
                      image: null,
                      name: "Animator",
                      role: "uploader",
                      username: "animator",
                    },
                  }
                : {
                    capabilities: EMPTY_USER_CAPABILITIES,
                    user: null,
                  },
            );
          case "getAccountSecurity":
            return Effect.succeed({ hasPassword: true });
          case "getAllPopularTags":
            return Effect.succeed([
              { id: 1, name: "effects", postCount: 12 },
              { id: 2, name: "fighting", postCount: 8 },
            ]);
          case "getAllTags":
            return Effect.succeed([
              { id: 1, name: "effects" },
              { id: 2, name: "fighting" },
            ]);
          case "fetchSavedSearches":
            return Effect.succeed([]);
          case "searchPosts":
            return Effect.succeed({
              data: [],
              meta: {
                pagination: {
                  currentPage: 0,
                  hasMore: false,
                  hasPrevious: false,
                  limit: 20,
                  offset: 0,
                  total: 0,
                  totalPages: 0,
                },
                popularTags: [],
              },
            });
          case "fetchNotifications":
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
          makeMockServerFns(),
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/",
      });

      yield* scene.expect(role("link", { name: "ViteSakuga" })).toBeVisible;
      yield* scene.expect(role("link", { name: /#effects/ })).toBeVisible;
      yield* scene.expect(role("link", { name: "Login" })).toBeVisible;
      yield* scene.expect(role("button", { name: "Keyboard shortcuts" }))
        .toBeVisible;
    }),
  );

  it.effect("navigates to /posts via G then P keyboard shortcut", () =>
    Effect.gen(function* () {
      const scene = yield* Scene.make(RouterView(), {
        layers: [
          makeMockServerFns(),
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/",
      });

      globalThis.window.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "g" }),
      );
      globalThis.window.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "p" }),
      );

      yield* scene.expectUrl("/posts");
    }),
  );

  it.effect("redirects anonymous visitor from /account to /login", () =>
    Effect.gen(function* () {
      const scene = yield* Scene.make(RouterView(), {
        layers: [
          makeMockServerFns(),
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/account",
      });

      yield* scene.expectUrl("/login?redirect=%2Faccount");
    }),
  );

  it.effect("redirects non-staff authenticated user from /admin to /", () =>
    Effect.gen(function* () {
      const scene = yield* Scene.make(RouterView(), {
        layers: [
          makeMockServerFns({ authenticated: true }),
          ToasterLive,
          ColorModeLive,
          Router.layer({ pages, root: rootRoute }),
        ],
        url: "/admin",
      });

      yield* scene.expectUrl("/");
      yield* scene.expect(role("link", { name: "Upload" })).toBeVisible;
      yield* scene.expect(role("link", { name: "Animator" })).toBeVisible;
    }),
  );

  it.effect(
    "server-renders /wiki, /news, /help, and /posts with status 200",
    () =>
      Effect.gen(function* () {
        for (const href of ["/", "/wiki", "/news", "/help", "/posts"]) {
          const result = yield* Scene.renderPage(
            href,
            { pages, root: rootRoute },
            {
              layers: [makeMockServerFns(), ToasterLive, ColorModeLive],
            },
          );
          expect(result.status).toBe(200);
          expect(result.html).toContain("ViteSakuga");
        }
      }),
  );
});
