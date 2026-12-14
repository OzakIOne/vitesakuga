// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role, text } from "sigil/test";
import { describe, expect } from "vitest";

import { makeAppScene } from "./harness";

const dispatchWindowKey = (key: string, init: KeyboardEventInit = {}) =>
  Effect.sync(() => {
    globalThis.window.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key, ...init }),
    );
  });

describe("GlobalShortcuts (Sigil Scene)", () => {
  it.effect("`?` opens the keyboard shortcuts dialog", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/",
      });

      yield* dispatchWindowKey("?", { shiftKey: true });

      yield* scene.expect(role("heading", { name: "Keyboard Shortcuts" }))
        .toBeVisible;
      yield* scene.expect(text("Navigate to Posts")).toBeVisible;
      yield* scene.expect(text("Navigate to Users")).toBeVisible;
      yield* scene.expect(text("Show keyboard shortcuts")).toBeVisible;
    }),
  );

  it.effect("`?` button opens the dialog and close trigger closes it", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/",
      });

      yield* scene.click(role("button", { name: "Keyboard shortcuts" }));
      yield* scene.expect(role("heading", { name: "Keyboard Shortcuts" }))
        .toBeVisible;

      yield* scene.click(role("button", { name: "Close keyboard shortcuts" }));
      yield* scene.expect(role("heading", { name: "Keyboard Shortcuts" }))
        .toBeHidden;
    }),
  );

  it.effect("Mod+K focuses the search input", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/posts",
      });

      yield* dispatchWindowKey("k", {
        ctrlKey: process.platform !== "darwin",
        metaKey: process.platform === "darwin",
      });
      yield* scene.settle;

      expect(globalThis.document.activeElement?.id).toBe("search-input");
    }),
  );

  it.effect("G then P navigates to posts", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/",
      });

      yield* dispatchWindowKey("g");
      yield* dispatchWindowKey("p");

      yield* scene.expectUrl(/\/posts(\?|$)/);
    }),
  );

  it.effect("G then U navigates to users", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/",
      });

      yield* dispatchWindowKey("g");
      yield* dispatchWindowKey("u");

      yield* scene.expectUrl(/\/users(\?|$)/);
    }),
  );

  it.effect("G then S focuses the search input", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/posts",
      });

      yield* dispatchWindowKey("g");
      yield* dispatchWindowKey("s");
      yield* scene.settle;

      expect(globalThis.document.activeElement?.id).toBe("search-input");
    }),
  );
});
