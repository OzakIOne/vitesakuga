import { Effect, Schema } from "effect";
import { Event as MachineEvent, Machine, State } from "sigil/machine";
import {
  PaginationMetaSchema,
  PostWithVotesSchema,
  searchPosts,
} from "src/lib/api/posts";

import {
  computeAnchorPostIndex,
  type FeedPageSummary,
} from "./feed-virtualizer";

export const FeedDateRangeSchema = Schema.Literals([
  "all",
  "today",
  "week",
  "month",
]);
export const FeedSortBySchema = Schema.Literals(["newest", "oldest"]);
export const FeedDiscoveryViewSchema = Schema.Literals([
  "chronological",
  "trending",
  "most-liked",
  "followed-tags",
  "under-seen",
  "random-study",
]);

const FeedQuerySchema = Schema.Struct({
  dateRange: FeedDateRangeSchema,
  q: Schema.String,
  randomSeed: Schema.Number,
  seriesTitle: Schema.String,
  sortBy: FeedSortBySchema,
  tags: Schema.Array(Schema.String),
  view: FeedDiscoveryViewSchema,
});

export type FeedQuery = typeof FeedQuerySchema.Type;

const FeedPageSchema = Schema.Struct({
  items: Schema.Array(PostWithVotesSchema),
  page: Schema.Number,
  pagination: PaginationMetaSchema,
});

export type FeedPage = typeof FeedPageSchema.Type;

const FeedPagesSchema = Schema.Record(Schema.String, FeedPageSchema);
export type FeedPages = typeof FeedPagesSchema.Type;

const FeedSeedSchema = Schema.Struct({
  data: Schema.Array(PostWithVotesSchema),
  pagination: PaginationMetaSchema,
});
export type FeedSeed = typeof FeedSeedSchema.Type;

const FeedRequestSchema = Schema.Struct({
  epoch: Schema.Number,
  id: Schema.Number,
  page: Schema.Number,
  query: FeedQuerySchema,
});

type FeedRequest = typeof FeedRequestSchema.Type;

const FeedErrorSchema = Schema.Struct({
  message: Schema.String,
  page: Schema.Number,
});

const PostsFeedState = State({
  Ready: {
    anchorPage: Schema.Number,
    anchorScrollKey: Schema.Number,
    buffersScheduled: Schema.Boolean,
    epoch: Schema.Number,
    error: Schema.NullOr(FeedErrorSchema),
    failedPages: Schema.Array(Schema.Number),
    nextRequestId: Schema.Number,
    pages: FeedPagesSchema,
    query: FeedQuerySchema,
    queue: Schema.Array(FeedRequestSchema),
    started: Schema.Boolean,
  },
});

type FeedState = typeof PostsFeedState.Type;

const PostsFeedEvent = MachineEvent({
  LoadNext: {},
  LoadPrevious: {},
  PageFailed: {
    epoch: Schema.Number,
    message: Schema.String,
    page: Schema.Number,
    requestId: Schema.Number,
  },
  PageLoaded: {
    epoch: Schema.Number,
    items: Schema.Array(PostWithVotesSchema),
    page: Schema.Number,
    pagination: PaginationMetaSchema,
    requestId: Schema.Number,
  },
  Reset: {
    anchorPage: Schema.Number,
    query: FeedQuerySchema,
    seed: Schema.NullOr(FeedSeedSchema),
  },
  Retry: {},
  Start: {},
});

type FeedEvent = typeof PostsFeedEvent.Type;
type FeedResetEvent = Extract<FeedEvent, { readonly _tag: "Reset" }>;
type FeedPageLoadedEvent = Extract<FeedEvent, { readonly _tag: "PageLoaded" }>;
type FeedPageFailedEvent = Extract<FeedEvent, { readonly _tag: "PageFailed" }>;

export type PostsFeedInput = {
  readonly anchorPage: number;
  readonly query: FeedQuery;
  readonly seed: FeedSeed;
};

export const feedQueryKey = (query: FeedQuery): string => JSON.stringify(query);

const feedPageKey = (page: number): string => String(page);

const getFeedPage = (pages: FeedPages, page: number): FeedPage | undefined =>
  pages[feedPageKey(page)];

export const sortedFeedPages = (pages: FeedPages): ReadonlyArray<FeedPage> =>
  Object.values(pages).toSorted((left, right) => left.page - right.page);

export const feedPageSummaries = (
  pages: FeedPages,
): ReadonlyArray<FeedPageSummary> =>
  sortedFeedPages(pages).map((page) => ({
    itemCount: page.items.length,
    page: page.page,
  }));

export const feedAnchorPostIndex = ({
  anchorPage,
  pages,
}: {
  readonly anchorPage: number;
  readonly pages: FeedPages;
}): number | null => {
  const anchor = getFeedPage(pages, anchorPage);
  if (anchor === undefined) {
    return null;
  }
  if (
    anchor.pagination.hasPrevious &&
    getFeedPage(pages, anchorPage - 1) === undefined
  ) {
    return null;
  }
  return computeAnchorPostIndex({
    anchorPage,
    pages: feedPageSummaries(pages),
  });
};

export const feedHasNextPage = (pages: FeedPages): boolean => {
  const sorted = sortedFeedPages(pages);
  return sorted.at(-1)?.pagination.hasMore ?? false;
};

export const feedHasPreviousPage = (pages: FeedPages): boolean =>
  sortedFeedPages(pages)[0]?.pagination.hasPrevious ?? false;

export type FeedQueueStatus = {
  readonly loadingAnchor: boolean;
  readonly loadingNext: boolean;
  readonly loadingPrevious: boolean;
};

export const feedQueueStatus = ({
  pages,
  queue,
}: {
  readonly pages: FeedPages;
  readonly queue: ReadonlyArray<{ readonly page: number }>;
}): FeedQueueStatus => {
  const active = queue[0];
  if (active === undefined) {
    return {
      loadingAnchor: false,
      loadingNext: false,
      loadingPrevious: false,
    };
  }
  const sorted = sortedFeedPages(pages);
  if (sorted.length === 0) {
    return {
      loadingAnchor: true,
      loadingNext: false,
      loadingPrevious: false,
    };
  }
  const first = sorted[0];
  const last = sorted.at(-1);
  return {
    loadingAnchor: false,
    loadingNext: last !== undefined && active.page > last.page,
    loadingPrevious: first !== undefined && active.page < first.page,
  };
};

const makeRequest = (state: FeedState, page: number): FeedRequest => ({
  epoch: state.epoch,
  id: state.nextRequestId,
  page,
  query: state.query,
});

const enqueuePage = (state: FeedState, page: number): FeedState => {
  if (page < 0) {
    return state;
  }
  if (getFeedPage(state.pages, page) !== undefined) {
    return state;
  }
  if (state.queue.some((request) => request.page === page)) {
    return state;
  }
  if (state.failedPages.includes(page)) {
    return state;
  }
  const request = makeRequest(state, page);
  return PostsFeedState.Ready({
    ...state,
    nextRequestId: state.nextRequestId + 1,
    queue: [...state.queue, request],
  });
};

const enqueueAnchorBuffers = (
  state: FeedState,
  pagination: FeedPage["pagination"],
): FeedState => {
  let next = PostsFeedState.Ready({
    ...state,
    buffersScheduled: true,
  });
  if (pagination.hasPrevious) {
    next = enqueuePage(next, next.anchorPage - 1);
  }
  if (pagination.hasMore) {
    next = enqueuePage(next, next.anchorPage + 1);
  }
  return next;
};

const startFeed = (state: FeedState): FeedState => {
  if (state.started) {
    return state;
  }
  let next = PostsFeedState.Ready({ ...state, started: true });
  const anchor = getFeedPage(next.pages, next.anchorPage);
  if (anchor === undefined) {
    return enqueuePage(next, next.anchorPage);
  }
  next = PostsFeedState.Ready({ ...next, buffersScheduled: true });
  if (anchor.pagination.hasPrevious) {
    next = enqueuePage(next, next.anchorPage - 1);
  }
  if (anchor.pagination.hasMore) {
    next = enqueuePage(next, next.anchorPage + 1);
  }
  return next;
};

const resetFeed = (state: FeedState, event: FeedResetEvent): FeedState => {
  const pages: FeedPages =
    event.seed === null
      ? {}
      : {
          [feedPageKey(event.anchorPage)]: {
            items: [...event.seed.data],
            page: event.anchorPage,
            pagination: event.seed.pagination,
          },
        };
  const next = PostsFeedState.Ready({
    anchorPage: event.anchorPage,
    anchorScrollKey: state.anchorScrollKey + 1,
    buffersScheduled: false,
    epoch: state.epoch + 1,
    error: null,
    failedPages: [],
    nextRequestId: state.nextRequestId,
    pages,
    query: event.query,
    queue: [],
    started: state.started,
  });
  if (!next.started) {
    return next;
  }
  const anchor = getFeedPage(next.pages, next.anchorPage);
  if (anchor === undefined) {
    return enqueuePage(next, next.anchorPage);
  }
  return enqueueAnchorBuffers(next, anchor.pagination);
};

const applyLoadedPage = (
  state: FeedState,
  event: FeedPageLoadedEvent,
): FeedState => {
  if (state.epoch !== event.epoch) {
    return state;
  }
  if (state.queue[0]?.id !== event.requestId) {
    return state;
  }
  const pageEntry: FeedPage = {
    items: [...event.items],
    page: event.page,
    pagination: event.pagination,
  };
  let next = PostsFeedState.Ready({
    ...state,
    error: state.error?.page === event.page ? null : state.error,
    failedPages: state.failedPages.filter((page) => page !== event.page),
    pages: {
      ...state.pages,
      [feedPageKey(event.page)]: pageEntry,
    },
    queue: state.queue.slice(1),
  });
  if (event.page === next.anchorPage && !next.buffersScheduled) {
    next = enqueueAnchorBuffers(next, event.pagination);
  }
  return next;
};

const applyFailedPage = (
  state: FeedState,
  event: FeedPageFailedEvent,
): FeedState => {
  if (state.epoch !== event.epoch) {
    return state;
  }
  if (state.queue[0]?.id !== event.requestId) {
    return state;
  }
  return PostsFeedState.Ready({
    ...state,
    error: {
      message: event.message,
      page: event.page,
    },
    failedPages: state.failedPages.includes(event.page)
      ? state.failedPages
      : [...state.failedPages, event.page],
    queue: state.queue.slice(1),
  });
};

const retryFailedPages = (state: FeedState): FeedState => {
  if (state.error === null && state.failedPages.length === 0) {
    return state;
  }
  const failedPages =
    state.failedPages.length > 0
      ? state.failedPages
      : state.error === null
        ? []
        : [state.error.page];
  const requests: Array<FeedRequest> = [];
  let nextRequestId = state.nextRequestId;
  for (const page of failedPages) {
    if (
      page < 0 ||
      getFeedPage(state.pages, page) !== undefined ||
      state.queue.some((request) => request.page === page) ||
      requests.some((request) => request.page === page)
    ) {
      continue;
    }
    requests.push({
      epoch: state.epoch,
      id: nextRequestId,
      page,
      query: state.query,
    });
    nextRequestId += 1;
  }
  return PostsFeedState.Ready({
    ...state,
    error: null,
    failedPages: [],
    nextRequestId,
    queue: [...requests, ...state.queue],
  });
};

const loadNextPage = (state: FeedState): FeedState => {
  if (!state.started) {
    return state;
  }
  const last = sortedFeedPages(state.pages).at(-1);
  if (last === undefined || !last.pagination.hasMore) {
    return state;
  }
  return enqueuePage(state, last.page + 1);
};

const loadPreviousPage = (state: FeedState): FeedState => {
  if (!state.started) {
    return state;
  }
  const first = sortedFeedPages(state.pages)[0];
  if (first === undefined || !first.pagination.hasPrevious) {
    return state;
  }
  return enqueuePage(state, first.page - 1);
};

const createInitialFeedState = (input: PostsFeedInput): FeedState =>
  PostsFeedState.Ready({
    anchorPage: input.anchorPage,
    anchorScrollKey: 0,
    buffersScheduled: false,
    epoch: 1,
    error: null,
    failedPages: [],
    nextRequestId: 1,
    pages: {
      [feedPageKey(input.anchorPage)]: {
        items: [...input.seed.data],
        page: input.anchorPage,
        pagination: input.seed.pagination,
      },
    },
    query: input.query,
    queue: [],
    started: false,
  });

export const postsFeedMachine = Machine.make({
  event: PostsFeedEvent,
  initial: createInitialFeedState,
  name: "posts-feed",
  state: PostsFeedState,
})
  .on(PostsFeedState.Ready, PostsFeedEvent.Start, ({ state }) =>
    startFeed(state),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.Reset, ({ state, event }) =>
    resetFeed(state, event),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.Retry, ({ state }) =>
    retryFailedPages(state),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.LoadNext, ({ state }) =>
    loadNextPage(state),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.LoadPrevious, ({ state }) =>
    loadPreviousPage(state),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.PageLoaded, ({ state, event }) =>
    applyLoadedPage(state, event),
  )
  .on(PostsFeedState.Ready, PostsFeedEvent.PageFailed, ({ state, event }) =>
    applyFailedPage(state, event),
  )
  .each(PostsFeedState.Ready, {
    items: (state) => state.queue.slice(0, 1),
    key: (item) => item.id,
    name: "posts-feed-page",
    run: ({ item }) => {
      const baseParams = {
        dateRange: item.query.dateRange,
        page: item.page,
        q: item.query.q,
        randomSeed: item.query.randomSeed,
        sortBy: item.query.sortBy,
        tags: [...item.query.tags],
        view: item.query.view,
      };
      return searchPosts({
        includePopularTags: false,
        params:
          item.query.seriesTitle.length > 0
            ? { ...baseParams, seriesTitle: item.query.seriesTitle }
            : baseParams,
      }).pipe(
        Effect.map((result) =>
          PostsFeedEvent.PageLoaded({
            epoch: item.epoch,
            items: result.data,
            page: item.page,
            pagination: result.meta.pagination,
            requestId: item.id,
          }),
        ),
        Effect.catch((error) =>
          Effect.succeed(
            PostsFeedEvent.PageFailed({
              epoch: item.epoch,
              message: error.message,
              page: item.page,
              requestId: item.id,
            }),
          ),
        ),
      );
    },
  });
