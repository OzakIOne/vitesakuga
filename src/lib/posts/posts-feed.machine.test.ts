import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { ServerFnError, ServerFns } from "sigil/fn";
import { Actor } from "sigil/machine";
import { parse } from "src/lib/effect/schema.utils";
import {
  type SearchPostsRequest,
  searchPostsRequestSchema,
} from "src/lib/posts/posts.schema";

import {
  type FeedQuery,
  type FeedSeed,
  feedAnchorPostIndex,
  feedHasNextPage,
  feedHasPreviousPage,
  feedQueueStatus,
  postsFeedMachine,
  type PostsFeedInput,
  sortedFeedPages,
} from "./posts-feed.machine";

const query: FeedQuery = {
  dateRange: "all",
  q: "",
  randomSeed: 0,
  seriesTitle: "",
  sortBy: "newest",
  tags: [],
  view: "chronological",
};

const PAGE_SIZE = 30;
const TOTAL_PAGES = 6;
const TOTAL_POSTS = PAGE_SIZE * TOTAL_PAGES;

const makePost = (id: number): FeedSeed["data"][number] => ({
  animeTitle: null,
  chapterNumber: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  description: `Post ${id}`,
  dislikes: 0,
  episodeNumber: null,
  id,
  likes: 0,
  relatedPostId: null,
  seasonNumber: null,
  source: null,
  sourceType: null,
  thumbnailKey: `thumb-${id}.jpg`,
  title: `Post ${id}`,
  userId: "user-1",
  version: 1,
  videoKey: `video-${id}.mp4`,
  videoMetadata: {},
  volumeNumber: null,
});

const paginationFor = (page: number): FeedSeed["pagination"] => ({
  currentPage: page + 1,
  hasMore: page < TOTAL_PAGES - 1,
  hasPrevious: page > 0,
  limit: PAGE_SIZE,
  offset: page * PAGE_SIZE,
  total: TOTAL_POSTS,
  totalPages: TOTAL_PAGES,
});

const dataFor = (page: number) =>
  Array.from({ length: PAGE_SIZE }, (_, index) =>
    makePost(page * PAGE_SIZE + index + 1),
  );

const resultFor = (page: number) => ({
  data: dataFor(page),
  meta: {
    pagination: paginationFor(page),
    popularTags: [],
  },
});

const inputFor = (anchorPage: number): PostsFeedInput => ({
  anchorPage,
  query,
  seed: {
    data: dataFor(anchorPage),
    pagination: paginationFor(anchorPage),
  },
});

const makeHarness = ({
  anchorPage,
  failOncePages = [],
}: {
  readonly anchorPage: number;
  readonly failOncePages?: ReadonlyArray<number>;
}) =>
  Effect.gen(function* () {
    const calls: Array<number> = [];
    const requests: Array<SearchPostsRequest> = [];
    const attempts = new Map<number, number>();
    const failures = new Set(failOncePages);
    const serverFns = Layer.succeed(
      ServerFns,
      ServerFns.of({
        call: (fn, input) => {
          if (fn.name !== "searchPosts") {
            return Effect.succeed(null);
          }
          const request = parse(searchPostsRequestSchema)(input);
          requests.push(request);
          const page = request.params.page;
          calls.push(page);
          attempts.set(page, (attempts.get(page) ?? 0) + 1);
          const shouldFail = failures.has(page) && attempts.get(page) === 1;
          return Effect.sleep(5).pipe(
            Effect.flatMap(() =>
              shouldFail
                ? Effect.fail(
                    new ServerFnError({
                      fn: "searchPosts",
                      message: `Failed page ${page}`,
                    }),
                  )
                : Effect.succeed(resultFor(page)),
            ),
          );
        },
      }),
    );
    const handle = yield* Actor.make(postsFeedMachine, {
      input: inputFor(anchorPage),
    }).pipe(Effect.provide(serverFns));
    return { calls, handle, requests };
  });

describe("postsFeedMachine", () => {
  it.effect(
    "prefetches previous then next page sequentially after the seeded anchor",
    () =>
      Effect.gen(function* () {
        const { calls, handle } = yield* makeHarness({ anchorPage: 2 });

        expect(
          feedAnchorPostIndex({
            anchorPage: handle.state().anchorPage,
            pages: handle.state().pages,
          }),
        ).toBeNull();

        handle.send.Start();
        expect(calls).toEqual([1]);
        yield* TestClock.adjust(5);
        expect(calls).toEqual([1, 3]);

        const loadedPrevious = handle.state().pages;
        expect(
          feedAnchorPostIndex({
            anchorPage: handle.state().anchorPage,
            pages: loadedPrevious,
          }),
        ).toBe(30);
        expect(
          feedQueueStatus({
            pages: loadedPrevious,
            queue: handle.state().queue,
          }).loadingNext,
        ).toBe(true);

        yield* TestClock.adjust(5);
        expect(
          sortedFeedPages(handle.state().pages).map((page) => page.page),
        ).toEqual([1, 2, 3]);
        expect(handle.state().queue).toEqual([]);
        expect(handle.state().error).toBeNull();
        expect(feedHasNextPage(handle.state().pages)).toBe(true);
        expect(feedHasPreviousPage(handle.state().pages)).toBe(true);
      }).pipe(Effect.scoped),
  );

  it.effect(
    "loads an external anchor first, then its previous and next buffers",
    () =>
      Effect.gen(function* () {
        const { calls, handle } = yield* makeHarness({ anchorPage: 2 });
        handle.send.Start();
        yield* TestClock.adjust(1);

        handle.send.Reset({
          anchorPage: 4,
          query,
          seed: null,
        });
        expect(calls).toEqual([1, 4]);
        expect(handle.state().pages).toEqual({});

        yield* TestClock.adjust(5);
        expect(calls).toEqual([1, 4, 3]);
        yield* TestClock.adjust(5);
        expect(calls).toEqual([1, 4, 3, 5]);
        yield* TestClock.adjust(5);

        expect(
          sortedFeedPages(handle.state().pages).map((page) => page.page),
        ).toEqual([3, 4, 5]);
        expect(handle.state().anchorPage).toBe(4);
        expect(handle.state().queue).toEqual([]);
      }).pipe(Effect.scoped),
  );

  it.effect("loads pages on demand in both directions", () =>
    Effect.gen(function* () {
      const { calls, handle } = yield* makeHarness({ anchorPage: 2 });
      handle.send.Start();
      yield* TestClock.adjust(10);
      expect(
        sortedFeedPages(handle.state().pages).map((page) => page.page),
      ).toEqual([1, 2, 3]);

      handle.send.LoadNext();
      expect(calls).toEqual([1, 3, 4]);
      yield* TestClock.adjust(5);
      expect(
        sortedFeedPages(handle.state().pages).map((page) => page.page),
      ).toEqual([1, 2, 3, 4]);

      handle.send.LoadPrevious();
      expect(calls).toEqual([1, 3, 4, 0]);
      yield* TestClock.adjust(5);
      expect(
        sortedFeedPages(handle.state().pages).map((page) => page.page),
      ).toEqual([0, 1, 2, 3, 4]);
      expect(handle.state().queue).toEqual([]);
    }).pipe(Effect.scoped),
  );

  it.effect("sends every active filter to the listing endpoint", () =>
    Effect.gen(function* () {
      const { handle, requests } = yield* makeHarness({ anchorPage: 0 });
      const filteredQuery: FeedQuery = {
        dateRange: "week",
        q: "mecha",
        randomSeed: 42,
        seriesTitle: "Frieren",
        sortBy: "oldest",
        tags: ["action", "sci-fi"],
        view: "trending",
      };

      handle.send.Reset({
        anchorPage: 2,
        query: filteredQuery,
        seed: null,
      });
      handle.send.Start();
      yield* TestClock.adjust(15);

      expect(requests).toHaveLength(3);
      expect(requests.map((request) => request.params.page)).toEqual([2, 1, 3]);
      expect(requests[0]?.params).toEqual({
        ...filteredQuery,
        page: 2,
      });
      expect(requests[0]?.includePopularTags).toBe(false);
    }).pipe(Effect.scoped),
  );

  it.effect("reports failures and retries the failed page first", () =>
    Effect.gen(function* () {
      const { calls, handle } = yield* makeHarness({
        anchorPage: 2,
        failOncePages: [1],
      });
      handle.send.Start();
      yield* TestClock.adjust(5);
      expect(calls).toEqual([1, 3]);
      expect(handle.state().error).toEqual({
        message: "Failed page 1",
        page: 1,
      });
      expect(handle.state().failedPages).toEqual([1]);
      expect(
        feedAnchorPostIndex({
          anchorPage: 2,
          pages: handle.state().pages,
        }),
      ).toBeNull();

      yield* TestClock.adjust(5);
      expect(handle.state().queue).toEqual([]);
      expect(handle.state().error).not.toBeNull();

      handle.send.Retry();
      expect(calls).toEqual([1, 3, 1]);
      expect(handle.state().error).toBeNull();
      yield* TestClock.adjust(5);
      expect(
        sortedFeedPages(handle.state().pages).map((page) => page.page),
      ).toEqual([1, 2, 3]);
      expect(handle.state().failedPages).toEqual([]);
    }).pipe(Effect.scoped),
  );
});
