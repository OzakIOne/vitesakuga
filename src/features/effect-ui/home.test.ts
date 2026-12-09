import { Router } from "@effect/ui";
import { HtmlLocator, HtmlPlay, HtmlScene } from "@effect/ui/html/testing";
import { Story, TestHost } from "@effect/ui/testing";
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { HomeEvents, HomeMessage, HomePage } from "src/features/effect-ui/home";
import {
  DeleteSavedSearch,
  SaveSearch,
} from "src/features/effect-ui/home-commands";
import type { SavedSearch } from "src/features/effect-ui/home-data";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import {
  navigationForHomeSearch,
  navigationForSavedSearch,
  navigationForTagFilter,
} from "src/features/effect-ui/home-navigation";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

const popularTags = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
];

const allTags = popularTags.map(({ id, name }) => ({ id, name }));

const anonymousSession = { actorId: null, hasMutationActor: false };
const mutationSession = { actorId: "demo", hasMutationActor: true };
const readOnlySession = { actorId: "demo", hasMutationActor: false };

const weeklySavedSearch: SavedSearch = {
  created_at: "2026-01-01T00:00:00.000Z",
  date_range: "week",
  id: 7,
  name: "Weekly action",
  q: "action",
  sort_by: "oldest",
  tags: ["sakuga"],
};

const anonymousDataLayer = demoDataLayer({
  popularTags,
  session: anonymousSession,
});

const routerLayer = (url = "/") => Router.memory({ routes: AppRoute, url });

const seedScene = (
  scene: HtmlScene.Steps<typeof HomePage>,
  options: {
    readonly savedSearches?: ReadonlyArray<SavedSearch>;
    readonly session?: {
      readonly actorId: string | null;
      readonly hasMutationActor: boolean;
    };
  } = {},
) => {
  scene.loaded("popularTags", popularTags);
  scene.loaded("allTags", allTags);
  const session = options.session ?? anonymousSession;
  scene.loaded("session", session);
  if (session.actorId !== null) {
    scene.loaded("savedSearches", options.savedSearches ?? []);
  }
  return scene;
};

it.effect("story: a typed query debounces and a submit emits a push", () =>
  Effect.gen(function* () {
    const s = yield* Story.make(HomePage, { route: HomeRoute.Home() });
    s.loaded("popularTags", popularTags);
    s.loaded("allTags", allTags);
    s.loaded("session", anonymousSession);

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

it.effect(
  "scene: renders heading, search input, tag filter, encoded tag links and anonymous login link",
  () =>
    Effect.gen(function* () {
      const scene = seedScene(
        yield* HtmlScene.make(HomePage, { route: HomeRoute.Home() }),
      );

      scene
        .expect(
          HtmlLocator.role("heading", {
            level: 1,
            name: "Find the moment you remember.",
          }),
        )
        .toExist();
      scene
        .expect(HtmlLocator.role("searchbox", { name: "Search posts" }))
        .toHaveAttribute("id", "search-input");
      scene
        .expect(HtmlLocator.role("combobox", { name: "Filter by tags" }))
        .toExist();
      scene
        .expect(HtmlLocator.role("link", { name: "action (8)" }))
        .toHaveAttribute("href", "/posts/tags/action");
      scene
        .expect(HtmlLocator.role("link", { name: "one piece (5)" }))
        .toHaveAttribute("href", "/posts/tags/one%20piece");
      scene
        .expect(HtmlLocator.role("link", { name: "Log in to save" }))
        .toHaveAttribute("href", "/login");

      scene
        .click(HtmlLocator.role("link", { name: "action (8)" }))
        .emitted(HomeEvents.RequestedTag({ name: "action" }));
    }),
);

it.effect("scene: seeds the search field from the URL", () =>
  Effect.gen(function* () {
    const scene = seedScene(
      yield* HtmlScene.make(HomePage, {
        route: HomeRoute.Home({ search: { q: "One Piece" } }),
      }),
    );

    scene
      .expect(HtmlLocator.role("searchbox", { name: "Search posts" }))
      .toHaveValue("One Piece");
  }),
);

it.effect(
  "scene: read-only session sees saved searches without save search button",
  () =>
    Effect.gen(function* () {
      const scene = seedScene(
        yield* HtmlScene.make(HomePage, { route: HomeRoute.Home() }),
        { session: readOnlySession },
      );

      scene
        .expect(HtmlLocator.role("button", { name: "Saved searches" }))
        .toExist();
      scene
        .expect(HtmlLocator.role("button", { name: "Save search" }))
        .toBeAbsent();
      scene
        .expect(HtmlLocator.role("link", { name: "Log in to save" }))
        .toBeAbsent();
    }),
);

it.effect("scene: applies and deletes a saved search from the dialog", () =>
  Effect.gen(function* () {
    const scene = seedScene(
      yield* HtmlScene.make(HomePage, { route: HomeRoute.Home() }),
      { savedSearches: [weeklySavedSearch], session: mutationSession },
    );

    scene
      .click(HtmlLocator.role("button", { name: "Saved searches" }))
      .click(HtmlLocator.role("button", { name: "Weekly action" }))
      .emitted(
        HomeEvents.RequestedSavedSearch({
          dateRange: "week",
          q: "action",
          sortBy: "oldest",
          tags: ["sakuga"],
        }),
      );

    scene
      .click(HtmlLocator.role("button", { name: "Saved searches" }))
      .click(HtmlLocator.role("button", { name: "Delete Weekly action" }))
      .expectExact(DeleteSavedSearch.make({ id: 7 }))
      .resolve(
        DeleteSavedSearch,
        HomeMessage.SucceededDeleteSavedSearch({ id: 7 }),
      );
  }),
);

it.effect("scene: saves a search through the dialog", () =>
  Effect.gen(function* () {
    const scene = seedScene(
      yield* HtmlScene.make(HomePage, { route: HomeRoute.Home() }),
      { savedSearches: [], session: mutationSession },
    );

    scene
      .type(HtmlLocator.role("searchbox", { name: "Search posts" }), "sakuga")
      .click(HtmlLocator.role("button", { name: "Save search" }))
      .type(
        HtmlLocator.role("textbox", { name: "Saved search name" }),
        "My search",
      )
      .click(HtmlLocator.role("button", { name: "Save" }))
      .expectExact(
        SaveSearch.make({
          dateRange: "all",
          name: "My search",
          q: "sakuga",
          sortBy: "newest",
          tags: [],
        }),
      )
      .resolve(
        SaveSearch,
        HomeMessage.SucceededSaveSearch({ name: "My search" }),
      )
      .expect(HtmlLocator.role("button", { name: "Save search" }))
      .toExist()
      .expect(HtmlLocator.role("dialog", { name: "Save this search" }))
      .toBeAbsent();
  }),
);

it.effect("play: filters by a tag picked in the combobox", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(HomePage, {
      route: HomeRoute.Home(),
    }).pipe(
      Effect.provide([
        demoDataLayer({
          popularTags,
          savedSearches: [],
          session: mutationSession,
        }),
        routerLayer(),
      ]),
    );

    yield* play.click(HtmlLocator.role("combobox", { name: "Filter by tags" }));
    yield* play.click(HtmlLocator.role("option", { name: "one piece" }));

    assert.deepEqual(play.root.emitted, [
      HomeEvents.RequestedTagFilter({ q: "", tags: ["one piece"] }),
    ]);
  }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "play: debounces long and cleared queries while ignoring short and stale drafts",
  () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(HomePage, {
        route: HomeRoute.Home(),
      }).pipe(Effect.provide([anonymousDataLayer, routerLayer()]));

      const searchbox = HtmlLocator.role("searchbox", { name: "Search posts" });

      yield* play.type(searchbox, "ab");
      yield* TestClock.adjust("1 second");
      yield* TestHost.settle;
      assert.deepEqual(play.root.emitted, []);

      yield* play.type(searchbox, "Old query");
      yield* TestClock.adjust("300 millis");
      yield* TestHost.settle;
      yield* play.type(searchbox, "Current query");
      yield* TestClock.adjust("499 millis");
      yield* TestHost.settle;
      assert.deepEqual(play.root.emitted, []);

      yield* TestClock.adjust("1 millis");
      yield* TestHost.settle;
      assert.deepEqual(play.root.emitted, [
        HomeEvents.RequestedSearch({ query: "Current query", replace: true }),
      ]);

      yield* play.type(searchbox, "Cleared later");
      yield* play.type(searchbox, "");
      yield* TestClock.adjust("500 millis");
      yield* TestHost.settle;
      assert.deepEqual(play.root.emitted, [
        HomeEvents.RequestedSearch({ query: "Current query", replace: true }),
        HomeEvents.RequestedSearch({ query: "", replace: true }),
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "play: clicking Search submits immediately and cancels pending debounce",
  () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(HomePage, {
        route: HomeRoute.Home(),
      }).pipe(Effect.provide([anonymousDataLayer, routerLayer()]));

      yield* play.type(
        HtmlLocator.role("searchbox", { name: "Search posts" }),
        "One Piece",
      );
      yield* play.click(HtmlLocator.role("button", { name: "Search" }));

      yield* TestClock.adjust("1 second");
      yield* TestHost.settle;

      assert.deepEqual(play.root.emitted, [
        HomeEvents.RequestedSearch({ query: "One Piece", replace: false }),
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect(
  "play: submitting the search form (Enter) submits immediately and cancels pending debounce",
  () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(HomePage, {
        route: HomeRoute.Home(),
      }).pipe(Effect.provide([anonymousDataLayer, routerLayer()]));

      const searchbox = HtmlLocator.role("searchbox", { name: "Search posts" });
      yield* play.type(searchbox, "One Piece");
      yield* play.submit(searchbox);

      yield* TestClock.adjust("1 second");
      yield* TestHost.settle;

      assert.deepEqual(play.root.emitted, [
        HomeEvents.RequestedSearch({ query: "One Piece", replace: false }),
      ]);
    }).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("play: unmounting cancels a pending search debounce", () =>
  Effect.gen(function* () {
    const emitted: Array<typeof HomeEvents.Type> = [];
    yield* Effect.scoped(
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(HomePage, {
          route: HomeRoute.Home(),
        }).pipe(Effect.provide([anonymousDataLayer, routerLayer()]));

        yield* play.type(
          HtmlLocator.role("searchbox", { name: "Search posts" }),
          "One Piece",
        );
        emitted.push(...play.root.emitted);
      }),
    );

    yield* TestClock.adjust("1 second");
    yield* TestHost.settle;
    assert.deepEqual(emitted, []);
  }).pipe(Effect.provide(TestHost.layer())),
);

it("maps home search, saved search and tag filter events to TanStack route destinations", () => {
  assert.deepEqual(
    navigationForHomeSearch({ query: "One Piece", replace: true }),
    {
      replace: true,
      search: {
        dateRange: "all",
        q: "One Piece",
        sortBy: "newest",
        tags: [],
      },
      to: "/posts",
    },
  );
  assert.deepEqual(
    navigationForHomeSearch({ query: "One Piece", replace: false }),
    {
      replace: false,
      search: {
        dateRange: "all",
        q: "One Piece",
        sortBy: "newest",
        tags: [],
      },
      to: "/posts",
    },
  );
  assert.deepEqual(
    navigationForSavedSearch({
      dateRange: "week",
      q: "action",
      sortBy: "oldest",
      tags: ["sakuga"],
    }),
    {
      search: {
        dateRange: "week",
        q: "action",
        sortBy: "oldest",
        tags: ["sakuga"],
      },
      to: "/posts",
    },
  );
  assert.deepEqual(
    navigationForTagFilter({ q: "fight", tags: ["one piece"] }),
    {
      replace: true,
      search: {
        dateRange: "all",
        q: "fight",
        sortBy: "newest",
        tags: ["one piece"],
      },
      to: "/posts",
    },
  );
});
