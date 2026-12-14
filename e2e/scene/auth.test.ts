// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { label, role, text } from "sigil/test";
import { describe } from "vitest";

import { makeAppScene } from "./harness";

describe("Auth flow (Sigil Scene)", () => {
  it.effect("login page renders form", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({ url: "/login" });

      yield* scene.expect(label(/Email/)).toBeVisible;
      yield* scene.expect(label(/Password/)).toBeVisible;
      yield* scene.expect(role("button", { name: "Sign in" })).toBeVisible;
    }),
  );

  it.effect("social login button recovers after provider failure", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        fetchOverride: async (request, next) => {
          if (
            new URL(request.url).pathname.includes("/api/auth/sign-in/social")
          ) {
            return Response.json(
              { message: "GitHub OAuth is temporarily unavailable" },
              { status: 500 },
            );
          }
          return next(request);
        },
        url: "/login",
      });

      const githubButton = role("button", { name: "GitHub" });
      yield* scene.click(githubButton);

      yield* scene.expect(text("Could Not Sign In")).toBeVisible;
      yield* scene.expect(text(/GitHub OAuth is temporarily unavailable/))
        .toBeVisible;
      yield* scene.expect(githubButton).toBeEnabled;
    }),
  );

  it.effect("social sign-up shows provider failures without crashing", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        fetchOverride: async (request, next) => {
          if (
            new URL(request.url).pathname.includes("/api/auth/sign-in/social")
          ) {
            return Response.json(
              { message: "GitHub OAuth is temporarily unavailable" },
              { status: 500 },
            );
          }
          return next(request);
        },
        url: "/signup",
      });

      const githubButton = role("button", { name: "GitHub" });
      yield* scene.click(githubButton);

      yield* scene.expect(text("Could Not Create Account")).toBeVisible;
      yield* scene.expect(text(/GitHub OAuth is temporarily unavailable/))
        .toBeVisible;
      yield* scene.expect(githubButton).toBeEnabled;
    }),
  );

  it.effect(
    "authenticated user sees account links and sign out clears state",
    () =>
      Effect.gen(function* () {
        const { remount, scene } = yield* makeAppScene({
          session: {
            id: "e2e-test-user",
            name: "E2E Test User",
            role: "uploader",
            username: "e2e_test_user",
          },
          url: "/",
        });

        yield* scene.expect(role("link", { name: "E2E Test User" }))
          .toBeVisible;
        yield* scene.expect(role("link", { name: "Upload" })).toBeVisible;

        const signOutBtn = role("button", { name: "Sign Out" });
        yield* scene.expect(signOutBtn).toBeVisible;
        yield* scene.click(signOutBtn);

        yield* scene.expect(text("Signed out")).toBeVisible;

        // handleSignOut triggers window.location.assign("/"); remounting reflects
        // the cleared session on reload.
        const reloaded = yield* remount("/");
        yield* reloaded.expect(role("link", { name: "Login" })).toBeVisible;
        yield* reloaded.expect(signOutBtn).toBeAbsent;
      }),
  );

  it.effect("upload page redirects to login when not authenticated", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({ url: "/upload" });

      yield* scene.expectUrl(/\/login\?redirect=%2Fupload/);
    }),
  );
});
