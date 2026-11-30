import { Router } from "@effect/ui";
import { ssr } from "@effect/ui/html/testing";
import { TestHost } from "@effect/ui/testing";
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { HomePage } from "src/features/effect-ui/home";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

const dataLayer = demoDataLayer({
  popularTags: [
    { id: 1, name: "action", postCount: 8 },
    { id: 2, name: "one piece", postCount: 5 },
  ],
  session: { actorId: null, hasMutationActor: false },
});

it.effect(
  "renders the home on the server and hydrates it without refetching",
  () =>
    Effect.gen(function* () {
      const result = yield* ssr(
        HomePage,
        { route: HomeRoute.Home() },
        { budget: "1 second" },
      ).pipe(
        Effect.provide([
          dataLayer,
          Router.memory({ routes: AppRoute, url: "/" }),
        ]),
      );

      assert.include(result.html, "action (8)");
      assert.deepEqual(result.adopted, ["/HomePage"]);
      assert.deepEqual(result.misses, []);
      assert.deepEqual(result.root.fetches(), []);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);
