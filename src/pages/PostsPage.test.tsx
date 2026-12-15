// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { ServerFnError, ServerFns } from "sigil/fn";
import { Router, RouterView } from "sigil/router";
import { role, Scene, text } from "sigil/test";
import { ColorModeLive } from "src/app/color-mode";
import { pages } from "src/app/pages";
import { rootRoute } from "src/app/route-defs";
import { ToasterLive } from "src/app/toaster";
import { EMPTY_USER_CAPABILITIES } from "src/lib/auth/capabilities";
import { parse } from "src/lib/effect/schema.utils";
import type { PostsSearchResult } from "src/lib/posts/posts-read.service";
import {
  type SearchPostsRequest,
  searchPostsRequestSchema,
} from "src/lib/posts/posts.schema";
import { describe, expect } from "vitest";

const PAGE_SIZE = 30;
const TOTAL_PAGES = 6;

const makePost = (id: number): PostsSearchResult["data"][number] => ({
  animeTitle: null,
  chapterNumber: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  description: `Description ${String(id).padStart(4, "0")}`,
  dislikes: 0,
  episodeNumber: null,
  id,
  likes: 0,
  relatedPostId: null,
  seasonNumber: null,
  source: null,
  sourceType: null,
  thumbnailKey: `thumb-${id}.jpg`,
  title: `Title ${String(id).padStart(4, "0")}`,
  userId: "user-1",
  version: 1,
  videoKey: `video-${id}.mp4`,
  videoMetadata: {},
  volumeNumber: null,
});

const resultForPage = (page: number): PostsSearchResult => ({
  data: Array.from({ length: PAGE_SIZE }, (_, index) =>
    makePost(page * PAGE_SIZE + index + 1),
  ),
  meta: {
    pagination: {
      currentPage: page + 1,
      hasMore: page < TOTAL_PAGES - 1,
      hasPrevious: page > 0,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
      total: PAGE_SIZE * TOTAL_PAGES,
      totalPages: TOTAL_PAGES,
    },
    popularTags: [],
  },
});

const makeMockServerFns = (options: {
  readonly failOncePages?: ReadonlyArray<number>;
  readonly requests: Array<SearchPostsRequest>;
}) => {
  const attempts = new Map<number, number>();
  const failures = new Set(options.failOncePages ?? []);
  return Layer.succeed(
    ServerFns,
    ServerFns.of({
      call: (fn, input) => {
        switch (fn.name) {
          case "getUserSessionContext":
            return Effect.succeed({
              capabilities: EMPTY_USER_CAPABILITIES,
              user: null,
            });
          case "getAllPopularTags":
          case "getAllTags":
          case "fetchSavedSearches":
            return Effect.succeed([]);
          case "searchPosts": {
            const request = parse(searchPostsRequestSchema)(input);
            options.requests.push(request);
            const page = request.params.page;
            attempts.set(page, (attempts.get(page) ?? 0) + 1);
            const shouldFail = failures.has(page) && attempts.get(page) === 1;
            return Effect.sleep(1).pipe(
              Effect.flatMap(() =>
                shouldFail
                  ? Effect.fail(
                      new ServerFnError({
                        fn: fn.name,
                        message: `Failed page ${page}`,
                      }),
                    )
                  : Effect.succeed(resultForPage(page)),
              ),
            );
          }
          default:
            return Effect.succeed(null);
        }
      },
    }),
  );
};

const setupScene = (options: {
  readonly failOncePages?: ReadonlyArray<number>;
  readonly requests: Array<SearchPostsRequest>;
  readonly url: string;
}) => {
  globalThis.window.innerWidth = 400;
  return Scene.make(RouterView(), {
    layers: [
      makeMockServerFns(options),
      ToasterLive,
      ColorModeLive,
      Router.layer({ pages, root: rootRoute }),
    ],
    url: options.url,
  });
};

const viewportOf = (root: HTMLElement): HTMLElement => {
  const element = root.querySelector('section[aria-label="Posts"]');
  if (!(element instanceof HTMLElement)) {
    throw new Error("Posts viewport is not rendered");
  }
  return element;
};

const dispatchScroll = (element: HTMLElement, scrollTop: number) => {
  element.scrollTop = scrollTop;
  element.dispatchEvent(new Event("scroll"));
};

const requestedPages = (requests: ReadonlyArray<SearchPostsRequest>) =>
  requests.map((request) => request.params.page);

describe("PostsPage infinite feed", () => {
  it.effect(
    "loads the URL page directly, restores its first post, and prefetches previous then next",
    () =>
      Effect.gen(function* () {
        const requests: Array<SearchPostsRequest> = [];
        const scene = yield* setupScene({
          requests,
          url: "/posts?page=2",
        });

        yield* scene.expectUrl("/posts?page=2");
        expect(requestedPages(requests)).toEqual([2, 1, 3]);
        expect(scene.root.textContent).toContain("Title 0061");
        expect(scene.root.textContent).not.toContain("Title 0031");
        expect(scene.root.textContent).not.toContain("Title 0001");
      }).pipe(Effect.scoped),
  );

  it.effect(
    "resets to an externally changed page and reloads its anchor buffers",
    () =>
      Effect.gen(function* () {
        const requests: Array<SearchPostsRequest> = [];
        const scene = yield* setupScene({
          requests,
          url: "/posts?page=2",
        });
        expect(requestedPages(requests)).toEqual([2, 1, 3]);

        yield* scene.navigate("/posts?page=4");
        yield* scene.expectUrl("/posts?page=4");

        expect(requestedPages(requests)).toEqual([2, 1, 3, 4, 3, 5]);
        expect(scene.root.textContent).toContain("Title 0121");
        expect(scene.root.textContent).not.toContain("Title 0061");
      }).pipe(Effect.scoped),
  );

  it.effect(
    "syncs the URL on page changes and loads next pages near the bottom",
    () =>
      Effect.gen(function* () {
        const requests: Array<SearchPostsRequest> = [];
        const scene = yield* setupScene({
          requests,
          url: "/posts",
        });
        expect(requestedPages(requests)).toEqual([0, 1]);
        const viewport = viewportOf(scene.root);

        yield* scene.run(
          Effect.sync(() => {
            dispatchScroll(viewport, 15_000);
          }),
        );
        yield* scene.expectUrl("/posts?page=1");
        expect(requestedPages(requests)).toEqual([0, 1, 2]);

        yield* scene.run(
          Effect.sync(() => {
            dispatchScroll(viewport, 18_000);
          }),
        );
        yield* scene.expectUrl("/posts?page=2");
        expect(scene.root.textContent).toContain("Title 0061");
      }).pipe(Effect.scoped),
  );

  it.effect(
    "loads previous pages near the top and preserves the visible position",
    () =>
      Effect.gen(function* () {
        const requests: Array<SearchPostsRequest> = [];
        const scene = yield* setupScene({
          requests,
          url: "/posts?page=2",
        });
        expect(requestedPages(requests)).toEqual([2, 1, 3]);
        const viewport = viewportOf(scene.root);
        expect(viewport.scrollTop).toBe(9_000);

        yield* scene.run(
          Effect.sync(() => {
            dispatchScroll(viewport, 0);
          }),
        );
        yield* scene.expectUrl("/posts?page=1");
        expect(requestedPages(requests)).toEqual([2, 1, 3, 0]);
        expect(viewport.scrollTop).toBe(9_000);
        expect(scene.root.textContent).toContain("Title 0031");
        expect(scene.root.textContent).not.toContain("Title 0001");
      }).pipe(Effect.scoped),
  );

  it.effect("resets the feed through the loader when filters change", () =>
    Effect.gen(function* () {
      const requests: Array<SearchPostsRequest> = [];
      const scene = yield* setupScene({
        requests,
        url: "/posts",
      });
      expect(requestedPages(requests)).toEqual([0, 1]);

      yield* scene.type(role("textbox", { name: "Search posts" }), "sakuga");
      yield* scene.click(role("button", { name: "Search" }));
      yield* scene.expectUrl("/posts?q=sakuga");

      const filteredPages = requests
        .filter((request) => request.params.q === "sakuga")
        .map((request) => request.params.page);
      expect(filteredPages).toEqual([0, 1]);
      expect(scene.root.textContent).toContain("Title 0001");
    }).pipe(Effect.scoped),
  );

  it.effect("shows a load alert and retries failed pages", () =>
    Effect.gen(function* () {
      const requests: Array<SearchPostsRequest> = [];
      const scene = yield* setupScene({
        failOncePages: [1],
        requests,
        url: "/posts?page=2",
      });

      yield* scene.expect(text(/Failed page 1/)).toBeVisible;
      expect(requestedPages(requests)).toEqual([2, 1, 3]);

      yield* scene.click(role("button", { name: "Retry" }));
      yield* scene.expect(text(/Failed page 1/)).toBeAbsent;
      expect(requestedPages(requests)).toEqual([2, 1, 3, 1]);
      expect(scene.root.textContent).toContain("Title 0061");
    }).pipe(Effect.scoped),
  );
});
