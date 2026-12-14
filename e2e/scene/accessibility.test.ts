// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role } from "sigil/test";
import { describe, expect } from "vitest";

import { makeAppScene } from "./harness";

describe("Accessibility regressions (Sigil Scene)", () => {
  it.effect("B5: skip link stays on Help and focuses its main content", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/help",
      });

      const skipLink = role("link", { name: "Skip to content" });
      yield* scene.expect(skipLink).toBeVisible;
      yield* scene.click(skipLink);

      yield* scene.expect(role("heading", { level: 1, name: "Help" }))
        .toBeVisible;
      yield* scene.expect(role("main")).toBeFocused;
      expect(globalThis.document.activeElement?.id).toBe("main-content");
    }),
  );

  it.effect("B5: feed exposes page-level heading", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/posts",
      });

      yield* scene.expect(role("heading", { level: 1, name: "Browse Posts" }))
        .toBeVisible;
    }),
  );
});
