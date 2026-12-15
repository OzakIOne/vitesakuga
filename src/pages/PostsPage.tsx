/** @jsxImportSource @sigil/jsx */
/* oxlint-disable jsx-a11y/no-noninteractive-tabindex -- the named virtualized scroll region must be keyboard focusable */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import { computed, watch } from "sigil/signal";
import { copyPostLink } from "src/app/copy-post-link";
import { loginRoute, postsRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  deleteSavedSearch,
  fetchSavedSearches,
  SavedSearchListSchema,
  saveSearch,
} from "src/lib/api/saved-searches";
import { getAllTags, TagListSchema } from "src/lib/api/tags";
import { hasPermission } from "src/lib/auth/capabilities";
import {
  computeAnchorRowIndex,
  computeFeedLayout,
  computeFirstVisibleFeedPage,
  computePrependScrollDelta,
  computeVisibleFeedRange,
  FEED_OVERSCAN_ROWS,
  shouldLoadNextFeedPage,
  shouldLoadPreviousFeedPage,
} from "src/lib/posts/feed-virtualizer";
import {
  FeedDateRangeSchema,
  FeedDiscoveryViewSchema,
  type FeedQuery,
  FeedSortBySchema,
  feedAnchorPostIndex,
  feedHasNextPage,
  feedHasPreviousPage,
  feedPageSummaries,
  feedQueryKey,
  feedQueueStatus,
  postsFeedMachine,
  sortedFeedPages,
} from "src/lib/posts/posts-feed.machine";
import type { DiscoveryView } from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Alert, Badge, EmptyState, Spinner } from "src/ui/feedback";
import { Field, Input, Select } from "src/ui/field";
import {
  IconBookmark,
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSlidersHorizontal,
  IconTrash2,
  IconX,
} from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";
import { usePostModals } from "src/ui/post-modals";
import {
  DiscoverySummary,
  DiscoveryViewSelector,
  PopularTagsPanel,
  TagCombobox,
} from "src/ui/search-controls";

import { PostCard, type PostCardActions } from "./PostCard";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 5,
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: 6,
  paddingInline: 4,
  width: "full",
});

const mobileFilterToggleClass = css.class({
  display: "flex",
  lg: {
    display: "none",
  },
});

const layoutGridClass = css.class({
  alignItems: "start",
  display: "grid",
  gap: 6,
  gridTemplateColumns: "minmax(0, 1fr)",
  lg: {
    gridTemplateColumns: "1fr 3fr",
  },
});

const sidebarDesktopClass = css.class({
  display: "none",
  flexDirection: "column",
  gap: 5,
  lg: {
    display: "flex",
    position: "sticky",
    top: "4.5rem",
  },
});

const sidebarMobileOpenClass = css.class({
  display: "flex",
});

const sidebarPanelClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 4,
  padding: 4,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const mainColumnClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 5,
  minWidth: 0,
});

const headerRowClass = css.class({
  alignItems: "baseline",
  display: "flex",
  flexWrap: "wrap",
  gap: 3,
  justifyContent: "space-between",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-100",
  },
});

const countTextClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  fontVariantNumeric: "tabular-nums",
  _dark: {
    color: "$tone-400",
  },
});

const searchRowClass = css.class({
  display: "flex",
  gap: 1.5,
});

const filterControlsClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const activeFiltersRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
});

const activeChipClass = css.class({
  alignItems: "center",
  backgroundColor: "$accent-50",
  borderColor: "$accent-200",
  borderRadius: "full",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$accent-800",
  display: "inline-flex",
  fontSize: "xs",
  gap: 1,
  paddingBlock: 0.5,
  paddingInline: 2,
  _dark: {
    backgroundColor: "$accent-950/40",
    borderColor: "$accent-800",
    color: "$accent-200",
  },
});

const chipRemoveBtnClass = css.class({
  alignItems: "center",
  backgroundColor: "transparent",
  borderWidth: 0,
  color: "inherit",
  cursor: "pointer",
  display: "inline-flex",
  padding: 0,
});

const noteTextClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-400",
  },
});

const gridClass = css.class({
  display: "grid",
  gap: 4,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  xl: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
});

const feedViewportClass = css.class({
  height: "calc(100dvh - 8rem)",
  overflowY: "auto",
  overscrollBehavior: "contain",
  position: "relative",
  width: "full",
  _focusVisible: {
    outlineColor: "$accent-500/50",
    outlineOffset: "2px",
    outlineStyle: "solid",
    outlineWidth: "2px",
  },
});

const feedCanvasClass = css.class({
  position: "relative",
  width: "full",
});

const feedRowClass = css.class({
  left: 0,
  paddingBottom: 4,
  position: "absolute",
  top: 0,
  width: "full",
});

const feedViewportWrapClass = css.class({
  position: "relative",
  width: "full",
});

const feedPreviousStatusClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "center",
  left: 0,
  paddingBlock: 2,
  pointerEvents: "none",
  position: "absolute",
  right: 0,
  top: 0,
  zIndex: "10",
});

const feedNextStatusClass = css.class({
  alignItems: "center",
  bottom: 0,
  display: "flex",
  justifyContent: "center",
  left: 0,
  paddingBlock: 2,
  pointerEvents: "none",
  position: "absolute",
  right: 0,
  zIndex: "10",
});

const feedLoadingStateClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  justifyContent: "center",
  paddingBlock: 12,
});

const savedRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const loginLinkClass = css.class({
  color: "$accent-600",
  fontSize: "xs",
  fontWeight: "medium",
  textDecoration: "none",
  _hover: { textDecoration: "underline" },
  _dark: { color: "$accent-400" },
});

const savedListClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const savedItemClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  gap: 2,
  justifyContent: "space-between",
  paddingBlock: 2,
  paddingInline: 3,
  _dark: { borderColor: "$tone-800" },
});

const savedLinkClass = css.class({
  color: "$tone-900",
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: 0.5,
  textDecoration: "none",
  _hover: { color: "$accent-600" },
  _dark: { color: "$tone-100", _hover: { color: "$accent-400" } },
});

const modalActionsClass = css.class({
  display: "flex",
  gap: 2,
  justifyContent: "flex-end",
});

type DateRange = typeof FeedDateRangeSchema.Type;
type SortBy = typeof FeedSortBySchema.Type;

const parseTagList = (raw: string): ReadonlyArray<string> =>
  raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const FilterDraftSchema = Schema.Struct({
  dateRange: FeedDateRangeSchema,
  q: Schema.String,
  randomSeed: Schema.Int,
  seriesTitle: Schema.String,
  sortBy: FeedSortBySchema,
  tagFilter: Schema.String,
  tags: Schema.Array(Schema.String),
  view: FeedDiscoveryViewSchema,
});

type FilterDraft = typeof FilterDraftSchema.Type;

type PostsSearch = ReturnType<Route.MatchHandle<typeof postsRoute>["search"]>;

const feedQueryFromSearch = (search: PostsSearch): FeedQuery => ({
  dateRange: search.dateRange ?? "all",
  q: search.q ?? "",
  randomSeed: search.randomSeed ?? 0,
  seriesTitle: (search.seriesTitle ?? "").trim(),
  sortBy: search.sortBy ?? "newest",
  tags: parseTagList(search.tags ?? ""),
  view: search.view ?? "chronological",
});

const isDateRange = (value: string): value is DateRange =>
  value === "all" || value === "today" || value === "week" || value === "month";

const isSortBy = (value: string): value is SortBy =>
  value === "newest" || value === "oldest";

const VirtualizerValueSchema = Schema.Struct({
  anchoredScrollKey: Schema.Number,
  columns: Schema.Number,
  containerWidth: Schema.Number,
  measuredHeights: Schema.Record(Schema.String, Schema.Number),
  scrollTop: Schema.Number,
  viewportHeight: Schema.Number,
});

type VirtualizerValue = typeof VirtualizerValueSchema.Type;

const readResponsiveColumns = (): number => {
  if (globalThis.window === undefined) {
    return 1;
  }
  if (globalThis.window.matchMedia("(min-width: 1280px)").matches) {
    return 3;
  }
  if (globalThis.window.matchMedia("(min-width: 640px)").matches) {
    return 2;
  }
  return 1;
};

const virtualizerMachine = valueMachine({
  events: {
    MeasureRow: { height: Schema.Number, key: Schema.String },
    Scroll: { scrollTop: Schema.Number },
    SetAnchor: {
      scrollKey: Schema.Number,
      scrollTop: Schema.Number,
    },
    SetViewport: {
      columns: Schema.Number,
      height: Schema.Number,
      width: Schema.Number,
    },
  },
  initial: (input: VirtualizerValue): VirtualizerValue => input,
  name: "posts-feed-virtualizer",
  on: {
    MeasureRow: (state, { height, key }) => {
      if (height <= 0) {
        return state;
      }
      const previous = state.measuredHeights[key];
      if (previous !== undefined && Math.abs(previous - height) < 0.5) {
        return state;
      }
      return {
        ...state,
        measuredHeights: { ...state.measuredHeights, [key]: height },
      };
    },
    Scroll: (state, { scrollTop }) =>
      state.scrollTop === scrollTop ? state : { ...state, scrollTop },
    SetAnchor: (state, { scrollKey, scrollTop }) =>
      state.anchoredScrollKey === scrollKey && state.scrollTop === scrollTop
        ? state
        : { ...state, anchoredScrollKey: scrollKey, scrollTop },
    SetViewport: (state, { columns, height, width }) => {
      const nextColumns = Math.max(1, Math.floor(columns));
      const nextHeight = height > 0 ? height : state.viewportHeight;
      if (
        state.columns === nextColumns &&
        state.containerWidth === width &&
        state.viewportHeight === nextHeight
      ) {
        return state;
      }
      return {
        ...state,
        columns: nextColumns,
        containerWidth: width,
        measuredHeights:
          state.columns === nextColumns && state.containerWidth === width
            ? state.measuredHeights
            : {},
        viewportHeight: nextHeight,
      };
    },
  },
  schema: VirtualizerValueSchema,
});

const initialVirtualizerValue = (): VirtualizerValue => ({
  anchoredScrollKey: -1,
  columns: 1,
  containerWidth: -1,
  measuredHeights: {},
  scrollTop: 0,
  viewportHeight: 800,
});

const INITIAL_ALL_TAGS: ReadonlyArray<{
  readonly id: number;
  readonly name: string;
}> = [];
const INITIAL_SAVED_SEARCHES: typeof SavedSearchListSchema.Type = [];

const toggleMachine = (name: string) =>
  valueMachine({
    events: { Close: {}, Open: {}, Toggle: {} },
    initial: false,
    name,
    on: {
      Close: () => false,
      Open: () => true,
      Toggle: (open) => !open,
    },
    schema: Schema.Boolean,
  });

const PostsPage = (match: Route.MatchHandle<typeof postsRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;
    const modals = yield* usePostModals();

    const makeDraftFromSearch = (): FilterDraft => {
      const s = match.search();
      return {
        dateRange: s.dateRange ?? "all",
        q: s.q ?? "",
        randomSeed: s.randomSeed ?? 0,
        seriesTitle: s.seriesTitle ?? "",
        sortBy: s.sortBy ?? "newest",
        tagFilter: "",
        tags: parseTagList(s.tags ?? ""),
        view: s.view ?? "chronological",
      };
    };

    const filters = yield* useMachine(
      valueMachine({
        events: {
          AddTag: { tag: Schema.String },
          ClearSeries: {},
          RemoveTag: { tag: Schema.String },
          Reset: {},
          SetDateRange: { dateRange: FeedDateRangeSchema },
          SetQuery: { q: Schema.String },
          SetSortBy: { sortBy: FeedSortBySchema },
          SetTagFilter: { tagFilter: Schema.String },
          SetView: {
            randomSeed: Schema.NullOr(Schema.Int),
            view: FeedDiscoveryViewSchema,
          },
          Sync: { draft: FilterDraftSchema },
        },
        initial: makeDraftFromSearch(),
        name: "posts-filter-draft",
        on: {
          AddTag: (state, { tag }) =>
            state.tags.includes(tag)
              ? state
              : { ...state, tags: [...state.tags, tag] },
          ClearSeries: (state) => ({ ...state, seriesTitle: "" }),
          RemoveTag: (state, { tag }) => ({
            ...state,
            tags: state.tags.filter((item) => item !== tag),
          }),
          Reset: (): FilterDraft => ({
            dateRange: "all",
            q: "",
            randomSeed: 0,
            seriesTitle: "",
            sortBy: "newest",
            tagFilter: "",
            tags: [],
            view: "chronological",
          }),
          SetDateRange: (state, { dateRange }) => ({ ...state, dateRange }),
          SetQuery: (state, { q }) => ({ ...state, q }),
          SetSortBy: (state, { sortBy }) => ({ ...state, sortBy }),
          SetTagFilter: (state, { tagFilter }) => ({ ...state, tagFilter }),
          SetView: (state, { randomSeed, view }) => ({
            ...state,
            randomSeed: randomSeed ?? state.randomSeed,
            view,
          }),
          Sync: (_, { draft }) => draft,
        },
        schema: FilterDraftSchema,
        task: {
          input: Schema.Struct({
            replace: Schema.optional(Schema.Boolean),
          }),
          run: ({ input, value }) =>
            Effect.gen(function* () {
              const router = yield* Router;
              const search = {
                dateRange: value.dateRange,
                q: value.q.trim(),
                randomSeed: value.randomSeed,
                seriesTitle: value.seriesTitle.trim(),
                sortBy: value.sortBy,
                tags: value.tags.join(","),
                view: value.view,
              };
              if (input.replace) {
                yield* router.navigate(postsRoute, { replace: true, search });
              } else {
                yield* router.navigate(postsRoute, { search });
              }
            }),
        },
      }),
    );
    const mobileFiltersOpen = yield* useMachine(
      toggleMachine("posts-mobile-filters"),
    );
    const saveDialog = yield* useMachine(toggleMachine("posts-save-dialog"));
    const savedListDialog = yield* useMachine(
      toggleMachine("posts-saved-list-dialog"),
    );

    const allTagsMachine = yield* useMachine(
      valueMachine({
        events: {},
        initial: INITIAL_ALL_TAGS,
        name: "posts-all-tags",
        schema: TagListSchema,
        task: {
          run: () =>
            getAllTags({}).pipe(Effect.catch(() => Effect.succeed([]))),
          success: TagListSchema,
        },
      }),
    );

    const savedSearchesMachine = yield* useMachine(
      valueMachine({
        events: {},
        initial: INITIAL_SAVED_SEARCHES,
        name: "posts-saved-searches",
        schema: SavedSearchListSchema,
        task: {
          run: () =>
            fetchSavedSearches({}).pipe(Effect.catch(() => Effect.succeed([]))),
          success: SavedSearchListSchema,
        },
      }),
    );

    const saveNameMachine = yield* useMachine(
      valueMachine({
        events: { Clear: {}, Set: { name: Schema.String } },
        initial: "",
        name: "posts-save-search-name",
        on: { Clear: () => "", Set: (_, { name }) => name },
        schema: Schema.String,
        task: {
          run: ({ value }) =>
            Effect.gen(function* () {
              const name = value.trim();
              if (name.length === 0) {
                toaster.push({
                  kind: "warning",
                  title: "Enter a name for the saved search",
                });
                return;
              }
              const s = filters.value();
              yield* saveSearch({
                dateRange: s.dateRange,
                name,
                q: s.q.trim(),
                sortBy: s.sortBy,
                tags: [...s.tags],
              }).pipe(
                Effect.tap(() =>
                  Effect.sync(() => {
                    toaster.push({
                      kind: "success",
                      title: `Saved search "${name}"`,
                    });
                    saveNameMachine.send.Clear();
                    saveDialog.send.Close();
                    savedSearchesMachine.run();
                  }),
                ),
                Effect.catch((error) =>
                  Effect.sync(() => {
                    toaster.push({
                      description: error.message,
                      kind: "error",
                      title: "Could not save search",
                    });
                  }),
                ),
              );
            }),
        },
      }),
    );

    const deleteSavedMachine = yield* useMachine(
      valueMachine({
        events: {},
        initial: 0,
        name: "posts-delete-saved-search",
        schema: Schema.Number,
        task: {
          input: Schema.Struct({ id: Schema.Number }),
          run: ({ input }) =>
            deleteSavedSearch({ id: input.id }).pipe(
              Effect.tap(() =>
                Effect.sync(() => {
                  toaster.push({ kind: "info", title: "Deleted saved search" });
                  savedSearchesMachine.run();
                }),
              ),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Could not delete saved search",
                  });
                }),
              ),
            ),
        },
      }),
    );

    const initialSearch = match.search();
    const initialSearchPage = initialSearch.page ?? 0;
    const initialFeedQuery = feedQueryFromSearch(initialSearch);
    const initialFeedData = match.data();

    const feed = yield* useMachine(postsFeedMachine, {
      input: {
        anchorPage: initialSearchPage,
        query: initialFeedQuery,
        seed: {
          data: initialFeedData.data,
          pagination: initialFeedData.meta.pagination,
        },
      },
    });
    const virtualizer = yield* useMachine(virtualizerMachine, {
      input: initialVirtualizerValue(),
    });

    const feedPages = feed.select((state) => state.pages);
    const feedQueue = feed.select((state) => state.queue);
    const feedError = feed.select((state) => state.error);
    const feedAnchorPage = feed.select((state) => state.anchorPage);
    const feedAnchorScrollKey = feed.select((state) => state.anchorScrollKey);
    const virtualColumns = virtualizer.select((value) => value.columns);
    const virtualContainerWidth = virtualizer.select(
      (value) => value.containerWidth,
    );
    const virtualMeasuredHeights = virtualizer.select(
      (value) => value.measuredHeights,
    );
    const virtualScrollTop = virtualizer.select((value) => value.scrollTop);
    const virtualViewportHeight = virtualizer.select(
      (value) => value.viewportHeight,
    );
    const virtualAnchoredScrollKey = virtualizer.select(
      (value) => value.anchoredScrollKey,
    );

    const feedContent = computed(() => {
      const pages = sortedFeedPages(feedPages());
      return {
        pages,
        posts: pages.flatMap((page) => page.items),
      };
    });

    const layout = computed(() =>
      computeFeedLayout({
        columns: virtualColumns(),
        containerWidth: virtualContainerWidth(),
        measuredHeights: virtualMeasuredHeights(),
        posts: feedContent().posts,
      }),
    );

    const rowStarts = computed(
      () =>
        new Map(
          layout().positions.map(
            (position) => [position.key, position.start] as const,
          ),
        ),
    );

    const visibleRange = computed(() =>
      computeVisibleFeedRange({
        overscan: FEED_OVERSCAN_ROWS,
        positions: layout().positions,
        scrollTop: virtualScrollTop(),
        viewportHeight: virtualViewportHeight(),
      }),
    );

    const anchorPostIndex = computed(() =>
      feedAnchorPostIndex({
        anchorPage: feedAnchorPage(),
        pages: feedPages(),
      }),
    );

    const isAnchored = computed(
      () => virtualAnchoredScrollKey() === feedAnchorScrollKey(),
    );

    const queueStatus = computed(() =>
      feedQueueStatus({ pages: feedPages(), queue: feedQueue() }),
    );

    const hasNextPage = computed(() => feedHasNextPage(feedPages()));
    const hasPreviousPage = computed(() => feedHasPreviousPage(feedPages()));

    let disposed = false;
    let viewportElement: HTMLElement | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let pendingCompensation: number | null = null;

    const updateViewport = () => {
      if (viewportElement === undefined) {
        return;
      }
      virtualizer.send.SetViewport({
        columns: readResponsiveColumns(),
        height: viewportElement.clientHeight,
        width: viewportElement.clientWidth,
      });
    };

    if (globalThis.window !== undefined) {
      const handleWindowResize = () => {
        updateViewport();
      };
      globalThis.window.addEventListener("resize", handleWindowResize);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          disposed = true;
          viewportElement = undefined;
          globalThis.window?.removeEventListener("resize", handleWindowResize);
          resizeObserver?.disconnect();
        }),
      );
    }

    let lastFeedQueryKey = feedQueryKey(initialFeedQuery);
    let lastWrittenPage = initialSearchPage;

    const seedForPage = (page: number) => {
      const data = match.data();
      const limit = data.meta.pagination.limit;
      const dataPage = limit > 0 ? data.meta.pagination.offset / limit : -1;
      return dataPage === page
        ? { data: data.data, pagination: data.meta.pagination }
        : null;
    };

    watch(() => {
      const search = match.search();
      const nextQuery = feedQueryFromSearch(search);
      const nextQueryKey = feedQueryKey(nextQuery);
      const nextPage = search.page ?? 0;
      if (nextQueryKey !== lastFeedQueryKey) {
        lastFeedQueryKey = nextQueryKey;
        lastWrittenPage = nextPage;
        filters.send.Sync({ draft: makeDraftFromSearch() });
        feed.send.Reset({
          anchorPage: nextPage,
          query: nextQuery,
          seed: seedForPage(nextPage),
        });
        return;
      }
      if (nextPage !== lastWrittenPage) {
        lastWrittenPage = nextPage;
        feed.send.Reset({
          anchorPage: nextPage,
          query: nextQuery,
          seed: null,
        });
      }
    });

    let trackedScrollKey = -1;
    let previousFirstRowKey: string | null = null;
    let previousFirstRowStart = 0;

    watch(() => {
      const currentAnchorScrollKey = feedAnchorScrollKey();
      const layoutValue = layout();
      const positions = layoutValue.positions;
      const currentFirstRowKey = layoutValue.rows[0]?.key ?? null;
      const currentFirstRowStart = positions[0]?.start ?? 0;
      const anchoredKey = virtualAnchoredScrollKey();
      const anchorIndex = anchorPostIndex();
      const wasAnchored = isAnchored();
      const scrollTopSnapshot = virtualScrollTop();
      const viewportHeight = virtualViewportHeight();
      const nextPageAvailable = hasNextPage();
      const previousPageAvailable = hasPreviousPage();
      const columns = virtualColumns();
      const pages = feedPages();

      const anchorChanged = currentAnchorScrollKey !== trackedScrollKey;
      if (anchorChanged) {
        trackedScrollKey = currentAnchorScrollKey;
        previousFirstRowKey = currentFirstRowKey;
        previousFirstRowStart = currentFirstRowStart;
        pendingCompensation = null;
      }

      let nextScrollTop = anchorChanged ? 0 : scrollTopSnapshot;
      let updateDomScroll = anchorChanged && viewportElement !== undefined;
      let deferredScrollTop: number | null = null;
      let markAnchored = false;

      if (anchoredKey !== currentAnchorScrollKey) {
        if (viewportElement !== undefined && anchorIndex !== null) {
          if (positions.length === 0) {
            markAnchored = true;
          } else {
            const rowIndex = computeAnchorRowIndex({
              anchorPostIndex: anchorIndex,
              columns,
              rowCount: positions.length,
            });
            if (rowIndex !== null) {
              const target = positions[rowIndex]?.start ?? 0;
              nextScrollTop = target;
              updateDomScroll = true;
              markAnchored = true;
            }
          }
        }
      } else if (
        wasAnchored &&
        previousFirstRowKey !== null &&
        currentFirstRowKey !== null &&
        currentFirstRowKey !== previousFirstRowKey &&
        viewportElement !== undefined
      ) {
        const delta = computePrependScrollDelta({
          positions,
          previousFirstKey: previousFirstRowKey,
          previousFirstStart: previousFirstRowStart,
        });
        if (delta !== 0) {
          const baseScrollTop =
            pendingCompensation ?? viewportElement.scrollTop;
          nextScrollTop = baseScrollTop + delta;
          pendingCompensation = nextScrollTop;
          deferredScrollTop = nextScrollTop;
          updateDomScroll = false;
        }
      }
      previousFirstRowKey = currentFirstRowKey;
      previousFirstRowStart = currentFirstRowStart;

      const anchoredAfter =
        anchoredKey === currentAnchorScrollKey || markAnchored;
      const nextVisiblePage =
        anchoredAfter && positions.length > 0
          ? computeFirstVisibleFeedPage({
              columns,
              pages: feedPageSummaries(pages),
              positions,
              scrollTop: nextScrollTop,
            })
          : null;
      const shouldWriteUrl =
        anchoredAfter &&
        nextVisiblePage !== null &&
        nextVisiblePage !== lastWrittenPage;
      const loadNext =
        anchoredAfter &&
        positions.length > 0 &&
        nextPageAvailable &&
        shouldLoadNextFeedPage({
          positions,
          scrollTop: nextScrollTop,
          viewportHeight,
        });
      const loadPrevious =
        anchoredAfter &&
        positions.length > 0 &&
        previousPageAvailable &&
        shouldLoadPreviousFeedPage({
          positions,
          scrollTop: nextScrollTop,
        });

      const shouldUpdateDom = updateDomScroll || deferredScrollTop !== null;
      const hasWork =
        shouldUpdateDom ||
        nextScrollTop !== scrollTopSnapshot ||
        markAnchored ||
        shouldWriteUrl ||
        loadNext ||
        loadPrevious;
      if (!hasWork) {
        return;
      }
      globalThis.queueMicrotask(() => {
        if (disposed) {
          return;
        }
        let appliedScrollTop = nextScrollTop;
        if (viewportElement !== undefined && shouldUpdateDom) {
          viewportElement.scrollTop = nextScrollTop;
          appliedScrollTop = viewportElement.scrollTop;
        }
        if (deferredScrollTop !== null) {
          pendingCompensation = null;
        }
        if (markAnchored) {
          virtualizer.send.SetAnchor({
            scrollKey: currentAnchorScrollKey,
            scrollTop: appliedScrollTop,
          });
        } else if (appliedScrollTop !== scrollTopSnapshot) {
          virtualizer.send.Scroll({ scrollTop: appliedScrollTop });
        }
        if (shouldWriteUrl && nextVisiblePage !== null) {
          lastWrittenPage = nextVisiblePage;
          match.setSearch(
            { page: nextVisiblePage },
            { replace: true, resetScroll: false },
          );
        }
        if (loadNext) {
          feed.send.LoadNext();
        }
        if (loadPrevious) {
          feed.send.LoadPrevious();
        }
      });
    });

    if (globalThis.window !== undefined) {
      globalThis.queueMicrotask(() => {
        if (!disposed) {
          feed.send.Start();
        }
      });
      allTagsMachine.run();
      if (match.context().user !== null) {
        savedSearchesMachine.run();
      }
    }

    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    const clearDebounce = () => {
      if (debounceTimer !== undefined) {
        clearTimeout(debounceTimer);
        debounceTimer = undefined;
      }
    };
    yield* Effect.addFinalizer(() => Effect.sync(clearDebounce));

    const scheduleAutoSearch = (nextQuery: string) => {
      clearDebounce();
      const trimmed = nextQuery.trim();
      if (trimmed.length > 2 || trimmed.length === 0) {
        debounceTimer = setTimeout(() => {
          filters.run({ replace: true });
        }, 500);
      }
    };

    const user = () => match.context().user;
    const capabilities = () => match.context().capabilities;
    const canSave = () => {
      const caps = capabilities();
      return caps.hasMutationActor && !caps.suspended;
    };
    const allTags = () => allTagsMachine.result() ?? [];
    const savedSearches = () => savedSearchesMachine.result() ?? [];
    const popularTags = () => match.data().meta.popularTags;
    const currentView = (): DiscoveryView =>
      match.search().view ?? "chronological";

    const handleFeedScroll = (event: Event) => {
      if (event.currentTarget instanceof HTMLElement) {
        virtualizer.send.Scroll({
          scrollTop: event.currentTarget.scrollTop,
        });
      }
    };

    const activeFilterCount = () => {
      const s = match.search();
      let count = 0;
      if ((s.q ?? "").trim().length > 0) count += 1;
      count += parseTagList(s.tags ?? "").length;
      if ((s.seriesTitle ?? "").trim().length > 0) count += 1;
      if ((s.view ?? "chronological") !== "chronological") count += 1;
      if ((s.dateRange ?? "all") !== "all") count += 1;
      if ((s.sortBy ?? "newest") !== "newest") count += 1;
      return count;
    };

    const cardActions = (): PostCardActions => ({
      canAddToPlaylist: hasPermission({
        capabilities: capabilities(),
        permission: "playlists:edit-own",
      }),
      canReport: capabilities().hasMutationActor && !capabilities().suspended,
      onAddToPlaylist: (postId) => modals.openPlaylistModal(postId),
      onReport: (postId) => modals.openReportModal(postId),
      onShare: (postId) => copyPostLink({ postId, toaster }),
    });

    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      clearDebounce();
      filters.run({});
    };

    return (
      <div class={pageClass}>
        <div class={mobileFilterToggleClass}>
          <Button
            aria-expanded={mobileFiltersOpen.value}
            onClick={() => mobileFiltersOpen.send.Toggle()}
            size="sm"
            variant="outline"
          >
            <IconSlidersHorizontal size={14} />
            Filters & Popular Tags
            {Show({
              children: () => <Badge tone="accent">{activeFilterCount}</Badge>,
              when: () => activeFilterCount() > 0,
            })}
            {() =>
              mobileFiltersOpen.value() ? (
                <IconChevronUp size={14} />
              ) : (
                <IconChevronDown size={14} />
              )
            }
          </Button>
        </div>

        <div class={layoutGridClass}>
          <aside
            aria-label="Search and filters"
            class={[
              sidebarDesktopClass,
              () => mobileFiltersOpen.value() && sidebarMobileOpenClass,
            ]}
          >
            <form class={sidebarPanelClass} onSubmit={handleSubmit}>
              <div class={searchRowClass}>
                <Input
                  aria-label="Search posts"
                  id="search-input"
                  onInput={(event) => {
                    if (event.currentTarget instanceof HTMLInputElement) {
                      const q = event.currentTarget.value;
                      filters.send.SetQuery({ q });
                      scheduleAutoSearch(q);
                    }
                  }}
                  placeholder="Search posts..."
                  value={() => filters.value().q}
                />
                <IconButton
                  aria-label="Search"
                  size="md"
                  type="submit"
                  variant="solid"
                >
                  <IconSearch size={16} />
                </IconButton>
              </div>

              <TagCombobox
                allTags={allTags}
                inputValue={() => filters.value().tagFilter}
                onAddTag={(tag) => {
                  filters.send.AddTag({ tag });
                  filters.run({});
                }}
                onInputChange={(tagFilter) =>
                  filters.send.SetTagFilter({ tagFilter })
                }
                onRemoveTag={(tag) => {
                  filters.send.RemoveTag({ tag });
                  filters.run({});
                }}
                placeholder="Add tag filter..."
                selectedTags={() => filters.value().tags}
              />

              <div class={savedRowClass}>
                {Show({
                  children: () => (
                    <>
                      {Show({
                        children: () => (
                          <Button
                            onClick={() => saveDialog.send.Open()}
                            size="xs"
                            variant="ghost"
                          >
                            <IconBookmark size={13} />
                            Save search
                          </Button>
                        ),
                        when: canSave,
                      })}
                      <Button
                        onClick={() => savedListDialog.send.Open()}
                        size="xs"
                        variant="ghost"
                      >
                        {() => `Saved (${savedSearches().length})`}
                      </Button>
                    </>
                  ),
                  fallback: (
                    <Link class={loginLinkClass} to={loginRoute}>
                      Log in to save
                    </Link>
                  ),
                  when: () => user() !== null,
                })}
              </div>

              {Show({
                children: () => (
                  <div class={activeFiltersRowClass}>
                    {Show({
                      children: () => (
                        <span class={activeChipClass}>
                          Series: {() => filters.value().seriesTitle}
                          <button
                            aria-label="Clear series filter"
                            class={chipRemoveBtnClass}
                            onClick={() => {
                              filters.send.ClearSeries();
                              filters.run({});
                            }}
                            type="button"
                          >
                            <IconX size={12} />
                          </button>
                        </span>
                      ),
                      when: () => filters.value().seriesTitle.trim().length > 0,
                    })}
                    <Button
                      onClick={() => {
                        filters.send.Reset();
                        filters.run({});
                      }}
                      size="xs"
                      variant="ghost"
                    >
                      Clear all
                    </Button>
                  </div>
                ),
                when: () => activeFilterCount() > 0,
              })}
            </form>

            <div class={sidebarPanelClass}>
              <DiscoveryViewSelector
                currentView={currentView}
                isAuthenticated={() => user() !== null}
                onSelectView={(view, randomSeed) => {
                  filters.send.SetView({
                    randomSeed: randomSeed ?? null,
                    view,
                  });
                  filters.run({});
                }}
              />

              {Show({
                children: () => (
                  <div class={filterControlsClass}>
                    <Field htmlFor="posts-sort-by" label="Sort by">
                      <Select
                        id="posts-sort-by"
                        onChange={(event) => {
                          if (
                            event.currentTarget instanceof HTMLSelectElement &&
                            isSortBy(event.currentTarget.value)
                          ) {
                            filters.send.SetSortBy({
                              sortBy: event.currentTarget.value,
                            });
                            filters.run({});
                          }
                        }}
                        value={() => filters.value().sortBy}
                      >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                      </Select>
                    </Field>

                    <Field htmlFor="posts-date-range" label="Date range">
                      <Select
                        id="posts-date-range"
                        onChange={(event) => {
                          if (
                            event.currentTarget instanceof HTMLSelectElement &&
                            isDateRange(event.currentTarget.value)
                          ) {
                            filters.send.SetDateRange({
                              dateRange: event.currentTarget.value,
                            });
                            filters.run({});
                          }
                        }}
                        value={() => filters.value().dateRange}
                      >
                        <option value="all">All time</option>
                        <option value="today">Today</option>
                        <option value="week">Past week</option>
                        <option value="month">Past month</option>
                      </Select>
                    </Field>
                  </div>
                ),
                fallback: (
                  <p class={noteTextClass}>
                    This view controls its own time window and ordering. Search
                    and tag filters still apply.
                  </p>
                ),
                when: () => currentView() === "chronological",
              })}
            </div>

            {Show({
              children: () => (
                <div class={sidebarPanelClass}>
                  <PopularTagsPanel tags={popularTags} />
                </div>
              ),
              when: () => popularTags().length > 0,
            })}
          </aside>

          <section class={mainColumnClass}>
            <div class={headerRowClass}>
              <h1 class={titleClass}>
                {() =>
                  filters.value().seriesTitle.trim().length > 0
                    ? `Series: ${filters.value().seriesTitle}`
                    : "Browse Posts"
                }
              </h1>
              <span class={countTextClass}>
                {() => {
                  const total = match.data().meta.pagination.total;
                  return `${total} ${total === 1 ? "post" : "posts"}`;
                }}
              </span>
            </div>

            <DiscoverySummary currentView={currentView} />

            {Show({
              children: (error) => (
                <Alert status="error" title="Could not load posts">
                  <p>{() => error().message}</p>
                  <div class={savedRowClass}>
                    <Button
                      onClick={() => feed.send.Retry()}
                      size="xs"
                      variant="outline"
                    >
                      Retry
                    </Button>
                    <Button
                      onClick={() => {
                        filters.send.Reset();
                        filters.run({});
                      }}
                      size="xs"
                      variant="ghost"
                    >
                      Clear filters
                    </Button>
                  </div>
                </Alert>
              ),
              when: () => feedError(),
            })}

            {Show({
              children: () => (
                <div class={feedLoadingStateClass}>
                  <Spinner label="Loading posts" size={20} />
                  <span class={countTextClass}>Loading posts...</span>
                </div>
              ),
              fallback: (
                <Show
                  children={() => (
                    <div class={feedViewportWrapClass}>
                      <section
                        aria-label="Posts"
                        class={feedViewportClass}
                        onScroll={handleFeedScroll}
                        ref={(element) => {
                          if (
                            globalThis.HTMLElement === undefined ||
                            !(element instanceof globalThis.HTMLElement)
                          ) {
                            return;
                          }
                          viewportElement = element;
                          globalThis.queueMicrotask(() => {
                            if (!disposed && viewportElement === element) {
                              updateViewport();
                            }
                          });
                          resizeObserver?.disconnect();
                          if (globalThis.ResizeObserver !== undefined) {
                            resizeObserver = new globalThis.ResizeObserver(
                              () => {
                                updateViewport();
                              },
                            );
                            resizeObserver.observe(element);
                          }
                        }}
                        tabIndex={0}
                      >
                        <div
                          class={feedCanvasClass}
                          style={() => ({
                            height: `${layout().totalHeight}px`,
                          })}
                        >
                          {For({
                            children: (row) => (
                              <div
                                class={feedRowClass}
                                ref={(element) => {
                                  if (
                                    globalThis.HTMLElement === undefined ||
                                    !(element instanceof globalThis.HTMLElement)
                                  ) {
                                    return;
                                  }
                                  const height =
                                    element.getBoundingClientRect().height;
                                  if (height > 0) {
                                    virtualizer.send.MeasureRow({
                                      height,
                                      key: row.key,
                                    });
                                  }
                                }}
                                style={() => ({
                                  transform: `translateY(${rowStarts().get(row.key) ?? row.start}px)`,
                                })}
                              >
                                <div class={gridClass}>
                                  {For({
                                    children: (post) => (
                                      <PostCard
                                        actions={cardActions()}
                                        post={post}
                                      />
                                    ),
                                    each: () => row.items,
                                    key: (post) => post.id,
                                  })}
                                </div>
                              </div>
                            ),
                            each: () => visibleRange().virtualRows,
                            key: (row) => row.key,
                          })}
                        </div>
                      </section>

                      {Show({
                        children: () => (
                          <div class={feedPreviousStatusClass}>
                            <Spinner label="Loading previous posts" size={16} />
                          </div>
                        ),
                        when: () => queueStatus().loadingPrevious,
                      })}

                      {Show({
                        children: () => (
                          <div class={feedNextStatusClass}>
                            <Spinner label="Loading next posts" size={16} />
                          </div>
                        ),
                        when: () => queueStatus().loadingNext,
                      })}
                    </div>
                  )}
                  fallback={
                    <Show
                      children={() => (
                        <EmptyState
                          action={
                            <Button
                              onClick={() => {
                                filters.send.Reset();
                                filters.run({});
                              }}
                              size="sm"
                              variant="outline"
                            >
                              Clear filters
                            </Button>
                          }
                          description="Try adjusting your search query, tags, or discovery view."
                          title="No posts match these filters"
                        />
                      )}
                      when={() => feedError() === null}
                    />
                  }
                  when={() => feedContent().posts.length > 0}
                />
              ),
              when: () => queueStatus().loadingAnchor,
            })}
          </section>
        </div>

        <DialogModal
          onClose={() => saveDialog.send.Close()}
          open={saveDialog.value}
          size="sm"
          title="Save this search"
        >
          <form
            class={savedListClass}
            onSubmit={(event) => {
              event.preventDefault();
              saveNameMachine.run();
            }}
          >
            <Field
              htmlFor="posts-saved-search-name"
              label="Search name"
              required
            >
              <Input
                id="posts-saved-search-name"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    saveNameMachine.send.Set({
                      name: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="e.g. Fighting sakuga"
                required
                value={saveNameMachine.value}
              />
            </Field>
            <div class={modalActionsClass}>
              <Button
                onClick={() => saveDialog.send.Close()}
                size="sm"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                loading={saveNameMachine.running}
                size="sm"
                type="submit"
                variant="solid"
              >
                Save
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => savedListDialog.send.Close()}
          open={savedListDialog.value}
          size="md"
          title="Saved searches"
        >
          {Show({
            children: () => (
              <div class={savedListClass}>
                {For({
                  children: (saved) => (
                    <div class={savedItemClass}>
                      <Link
                        class={savedLinkClass}
                        onClick={() => savedListDialog.send.Close()}
                        search={{
                          dateRange: saved.date_range,
                          q: saved.q,
                          sortBy: saved.sort_by,
                          tags: saved.tags.join(","),
                        }}
                        to={postsRoute}
                      >
                        <strong>{saved.name}</strong>
                        <span class={noteTextClass}>
                          {[
                            saved.q.length > 0 ? `"${saved.q}"` : null,
                            saved.tags.length > 0
                              ? saved.tags.map((t) => `#${t}`).join(" ")
                              : null,
                          ]
                            .filter((p): p is string => p !== null)
                            .join(" · ") || "All posts"}
                        </span>
                      </Link>
                      <IconButton
                        aria-label={`Delete saved search ${saved.name}`}
                        disabled={deleteSavedMachine.running}
                        onClick={() => deleteSavedMachine.run({ id: saved.id })}
                        size="xs"
                        variant="ghost"
                      >
                        <IconTrash2 size={14} />
                      </IconButton>
                    </div>
                  ),
                  each: savedSearches,
                  key: (saved) => saved.id,
                })}
              </div>
            ),
            fallback: (
              <EmptyState
                description="Save your current filters to jump back to them anytime."
                size="compact"
                title="No saved searches yet"
                titleAs="p"
              />
            ),
            when: () => savedSearches().length > 0,
          })}
        </DialogModal>

        {modals.view}
      </div>
    );
  });

export default PostsPage;
