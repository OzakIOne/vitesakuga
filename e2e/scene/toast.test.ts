// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role, text } from "sigil/test";
import { ToasterService } from "src/app/toaster";
import { describe, expect } from "vitest";

import { makeAppScene } from "./harness";

describe("Toast (Sigil Scene)", () => {
  it.effect("stacks multiple toasts and caps visible queue at 5", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({ url: "/" });

      yield* scene.run(
        Effect.gen(function* () {
          const toaster = yield* ToasterService;
          toaster.push({
            description: "First detail",
            kind: "info",
            title: "Toast 1",
          });
          toaster.push({
            description: "Second detail",
            kind: "success",
            title: "Toast 2",
          });
          toaster.push({
            description: "Third detail",
            kind: "warning",
            title: "Toast 3",
          });
          toaster.push({ kind: "error", title: "Toast 4" });
          toaster.push({ kind: "info", title: "Toast 5" });
          toaster.push({ kind: "success", title: "Toast 6" });
        }),
      );

      yield* scene.expect(text("Toast 1")).toBeAbsent;
      yield* scene.expect(text("Toast 2")).toBeVisible;
      yield* scene.expect(text("Toast 6")).toBeVisible;

      const items = yield* scene.run(
        Effect.gen(function* () {
          const toaster = yield* ToasterService;
          return toaster.items();
        }),
      );
      expect(items).toHaveLength(5);
    }),
  );

  it.effect("dismisses a toast when its close button is clicked", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({ url: "/" });

      yield* scene.run(
        Effect.gen(function* () {
          const toaster = yield* ToasterService;
          toaster.push({
            description: "Saved successfully",
            kind: "success",
            title: "Dismissable toast",
          });
        }),
      );

      yield* scene.expect(text("Dismissable toast")).toBeVisible;
      yield* scene.click(role("button", { name: /dismiss|close/i }));
      yield* scene.expect(text("Dismissable toast")).toBeAbsent;
    }),
  );
});
