// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { Scene } from "sigil/test";
import { ColorModeLive } from "src/app/color-mode";
import { pages } from "src/app/pages";
import { rootRoute } from "src/app/route-defs";
import { ToasterLive } from "src/app/toaster";
import { describe, expect } from "vitest";

import { makeAppScene } from "./harness";

describe("SSR rendering (Sigil Scene)", () => {
  it.effect(
    "server-renders core public routes with status 200 and no errors",
    () =>
      Effect.gen(function* () {
        const { serverFnsLayer } = yield* makeAppScene({ url: "/" });

        for (const href of [
          "/",
          "/wiki",
          "/news",
          "/help",
          "/posts",
          "/login",
        ]) {
          const result = yield* Scene.renderPage(
            href,
            { pages, root: rootRoute },
            {
              layers: [serverFnsLayer, ToasterLive, ColorModeLive],
            },
          );
          expect(result.status).toBe(200);
          expect(result.html).toContain("ViteSakuga");
        }
      }),
  );
});
