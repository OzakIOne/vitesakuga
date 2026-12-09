import { Router } from "@effect/ui";
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { Play } from "@effect/ui/testing";
import { Story } from "@effect/ui/testing";
import { TestHost } from "@effect/ui/testing";
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { HomeEvents, HomeMessage, HomePage } from "src/features/effect-ui/home";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

const popularTags = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
];

const dataLayer = demoDataLayer({
  popularTags,
  session: { actorId: null, hasMutationActor: false },
});

const routerLayer = () => Router.memory({ routes: AppRoute, url: "/" });

it.effect("story: a typed query debounces and a submit emits a push", () =>
  Effect.gen(function* () {
    const s = yield* Story.make(HomePage, { route: HomeRoute.Home() });
    s.loaded("popularTags", popularTags);
    s.loaded(
      "allTags",
      popularTags.map(({ id, name }) => ({ id, name })),
    );
    s.loaded("session", { actorId: null, hasMutationActor: false });

    s.send(HomeMessage.UpdatedSearchQuery({ query: "ab" }));
    assert.strictEqual(s.model.queryDraft, "ab");
    assert.ok(
      !s.subscriptions.some((key) => key.startsWith("search-debounce")),
    );

    s.send(HomeMessage.UpdatedSearchQuery({ query: "One Piece" }));
    assert.strictEqual(s.model.searchPending, true);
    assert.strictEqual(s.model.searchRevision, 2);
    assert.strictEqual(
      s.subscriptions.filter((key) => key.startsWith("search-debounce")).length,
      1,
    );

    s.send(
      HomeMessage.ElapsedSearchDebounce({ query: "One Piece", revision: 2 }),
    );
    assert.strictEqual(s.model.searchPending, false);
    s.emitted(
      HomeEvents.RequestedSearch({ query: "One Piece", replace: true }),
    );

    s.send(HomeMessage.SubmittedSearch());
    s.emitted(
      HomeEvents.RequestedSearch({ query: "One Piece", replace: false }),
    );
  }),
);

it.effect("play: the 500 ms subscription emits the replace search", () =>
  Effect.gen(function* () {
    const play = yield* Play.make(HomePage, {
      route: HomeRoute.Home(),
    }).pipe(Effect.provide([dataLayer, routerLayer()]));

    play.root.send(HomeMessage.UpdatedSearchQuery({ query: "One Piece" }));
    const model = play.root.model();
    assert.ok(model !== undefined);
    assert.strictEqual(model.queryDraft, "One Piece");
    assert.deepEqual(play.root.emitted, []);
    yield* TestHost.settle;

    yield* TestClock.adjust("500 millis");
    yield* TestHost.settle;

    assert.deepEqual(play.root.emitted, [
      HomeEvents.RequestedSearch({ query: "One Piece", replace: true }),
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("play: submit cancels the pending debounce", () =>
  Effect.gen(function* () {
    const play = yield* Play.make(HomePage, {
      route: HomeRoute.Home(),
    }).pipe(Effect.provide([dataLayer, routerLayer()]));

    play.root.send(HomeMessage.UpdatedSearchQuery({ query: "One Piece" }));
    play.root.send(HomeMessage.SubmittedSearch());

    yield* TestClock.adjust("1 second");
    yield* TestHost.settle;

    assert.deepEqual(play.root.emitted, [
      HomeEvents.RequestedSearch({ query: "One Piece", replace: false }),
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("scene: renders the search, tag filter and tag links", () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(HomePage, {
      route: HomeRoute.Home(),
    });

    scene.loaded("popularTags", popularTags);
    scene.loaded(
      "allTags",
      popularTags.map(({ id, name }) => ({ id, name })),
    );
    scene.loaded("session", { actorId: null, hasMutationActor: false });

    scene
      .expect(HtmlLocator.role("searchbox", { name: "Search posts" }))
      .toExist();
    scene
      .expect(HtmlLocator.role("combobox", { name: "Filter by tags" }))
      .toExist();
    scene
      .expect(HtmlLocator.role("link", { name: "action (8)" }))
      .toHaveAttribute("href", "/posts/tags/action");
    scene
      .expect(HtmlLocator.role("link", { name: "Log in to save" }))
      .toHaveAttribute("href", "/login");
  }),
);
