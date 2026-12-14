// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { label, role, text } from "sigil/test";
import { describe } from "vitest";

import { makeAppScene } from "./harness";

describe("Convert & Upload UI (Sigil Scene)", () => {
  it.effect("renders convert page with disabled Convert button initially", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: { id: "e2e-test-user", name: "E2E Test User" },
        url: "/convert",
      });

      yield* scene.expect(role("heading", { level: 1, name: "Convert Video" }))
        .toBeVisible;
      yield* scene.expect(label("Source video")).toBeVisible;
      yield* scene.expect(role("button", { name: "Convert" })).toBeDisabled;
      yield* scene.expect(text(/Files never leave your device/i)).toBeVisible;
    }),
  );

  it.effect(
    "shows output format select and CRF quality control after file selection",
    () =>
      Effect.gen(function* () {
        const { scene } = yield* makeAppScene({
          session: { id: "e2e-test-user", name: "E2E Test User" },
          url: "/convert",
        });

        const file = new File([new Uint8Array([0, 1, 2, 3])], "clip.mp4", {
          type: "video/mp4",
        });
        yield* scene.upload(label("Source video"), [file]);

        yield* scene.expect(text("clip.mp4")).toBeVisible;
        yield* scene.expect(label("Output format")).toBeVisible;
        yield* scene.expect(role("button", { name: "Convert" })).toBeDisabled;

        // Selecting a transcode format exposes the CRF quality slider.
        yield* scene.select(label("Output format"), "0");
        yield* scene.expect(label("Video quality (CRF)")).toBeVisible;
        yield* scene.expect(role("button", { name: "Convert" })).toBeEnabled;
      }),
  );

  it.effect("renders upload form for authenticated users", () =>
    Effect.gen(function* () {
      const { scene } = yield* makeAppScene({
        session: {
          id: "e2e-test-user",
          name: "E2E Test User",
          role: "uploader",
        },
        url: "/upload",
      });

      yield* scene.expect(role("heading", { level: 1, name: "Upload Post" }))
        .toBeVisible;
      yield* scene.expect(label(/Title/)).toBeVisible;
      yield* scene.expect(label(/Description/)).toBeVisible;
      yield* scene.expect(label(/Video file/)).toBeVisible;
      yield* scene.expect(role("button", { name: "Publish Post" })).toBeVisible;
    }),
  );
});
