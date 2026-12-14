/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import { watch } from "sigil/signal";
import { loginRoute, postsRoute, postsTagRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { key } from "src/lib/api/keys";
import { PostWithVotesSchema, searchPosts } from "src/lib/api/posts";
import { setTagFollowed } from "src/lib/api/tags";
import { hasPermission } from "src/lib/auth/capabilities";
import type { DiscoveryView } from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Alert, EmptyState, Spinner } from "src/ui/feedback";
import { Field, Input, Select } from "src/ui/field";
import {
  IconBookmark,
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconSlidersHorizontal,
} from "src/ui/icons";
import { usePostModals } from "src/ui/post-modals";
import {
  DiscoverySummary,
  DiscoveryViewSelector,
  PopularTagsPanel,
} from "src/ui/search-controls";

import { PostCard, type PostCardActions } from "./PostCard";

type DateRange = "all" | "month" | "today" | "week";
type SortBy = "newest" | "oldest";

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

const mobileToggleClass = css.class({
  display: "flex",
  lg: { display: "none" },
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

const headerClass = css.class({
  alignItems: "center",
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 4,
  justifyContent: "space-between",
  paddingBottom: 4,
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const titleWrapClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1,
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-100",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const searchRowClass = css.class({
  display: "flex",
  gap: 1.5,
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

const loadMoreWrapClass = css.class({
  display: "flex",
  justifyContent: "center",
  paddingTop: 2,
});

const DateRangeSchema = Schema.Literals(["all", "today", "week", "month"]);
const SortBySchema = Schema.Literals(["newest", "oldest"]);
const DiscoveryViewSchema = Schema.Literals([
  "chronological",
  "trending",
  "most-liked",
  "followed-tags",
  "under-seen",
  "random-study",
]);

const TagFilterSchema = Schema.Struct({
  dateRange: DateRangeSchema,
  q: Schema.String,
  randomSeed: Schema.Int,
  sortBy: SortBySchema,
  view: DiscoveryViewSchema,
});

type TagFilterState = typeof TagFilterSchema.Type;

const isDateRange = (value: string): value is DateRange =>
  value === "all" || value === "today" || value === "week" || value === "month";

const isSortBy = (value: string): value is SortBy =>
  value === "newest" || value === "oldest";

const ExtraPagesStateSchema = Schema.Struct({
  error: Schema.NullOr(Schema.String),
  hasMore: Schema.Boolean,
  items: Schema.Array(PostWithVotesSchema),
  lastPage: Schema.Number,
});

const followActionMachine = valueMachine({
  events: {},
  initial: false,
  name: "tag-follow-toggle",
  schema: Schema.Boolean,
  task: {
    input: Schema.Struct({
      currentlyFollowed: Schema.Boolean,
      tagName: Schema.String,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        const effect = setTagFollowed({
          followed: !input.currentlyFollowed,
          tagName: input.tagName,
        });
        yield* effect.pipe(
          Effect.tap(() =>
            reactivity.invalidate([key("tagFollow", input.tagName)]),
          ),
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: input.currentlyFollowed
                  ? `Unfollowed #${input.tagName}`
                  : `Following #${input.tagName}`,
              });
            }),
          ),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Could not update tag follow",
              });
            }),
          ),
        );
      }),
  },
});

const TagPostsPage = (match: Route.MatchHandle<typeof postsTagRoute>) =>
  Effect.gen(function* () {
    const router = yield* Router;
    const toaster = yield* ToasterService;
    const modals = yield* usePostModals();
    const followAction = yield* useMachine(followActionMachine);

    const mobileFiltersOpen = yield* useMachine(
      valueMachine({
        events: { Toggle: {} },
        initial: false,
        name: "tag-mobile-filters",
        on: { Toggle: (open) => !open },
        schema: Schema.Boolean,
      }),
    );

    const makeDraft = (): TagFilterState => {
      const s = match.search();
      return {
        dateRange: s.dateRange ?? "all",
        q: s.q ?? "",
        randomSeed: s.randomSeed ?? 0,
        sortBy: s.sortBy ?? "newest",
        view: s.view ?? "chronological",
      };
    };

    const filters = yield* useMachine(
      valueMachine({
        events: {
          Reset: {},
          SetDateRange: { dateRange: DateRangeSchema },
          SetQuery: { q: Schema.String },
          SetSortBy: { sortBy: SortBySchema },
          SetView: {
            randomSeed: Schema.NullOr(Schema.Int),
            view: DiscoveryViewSchema,
          },
          Sync: { draft: TagFilterSchema },
        },
        initial: makeDraft(),
        name: "tag-posts-filters",
        on: {
          Reset: (): TagFilterState => ({
            dateRange: "all",
            q: "",
            randomSeed: 0,
            sortBy: "newest",
            view: "chronological",
          }),
          SetDateRange: (state, { dateRange }) => ({ ...state, dateRange }),
          SetQuery: (state, { q }) => ({ ...state, q }),
          SetSortBy: (state, { sortBy }) => ({ ...state, sortBy }),
          SetView: (state, { randomSeed, view }) => ({
            ...state,
            randomSeed: randomSeed ?? state.randomSeed,
            view,
          }),
          Sync: (_, { draft }) => draft,
        },
        schema: TagFilterSchema,
        task: {
          input: Schema.Struct({ replace: Schema.optional(Schema.Boolean) }),
          run: ({ input, value }) => {
            const search = {
              dateRange: value.dateRange,
              q: value.q.trim(),
              randomSeed: value.randomSeed,
              sortBy: value.sortBy,
              view: value.view,
            };
            const params = { tag: match.params.tag };
            return input.replace
              ? router.navigate(postsTagRoute, {
                  params,
                  replace: true,
                  search,
                })
              : router.navigate(postsTagRoute, { params, search });
          },
        },
      }),
    );

    const initialExtraPages: typeof ExtraPagesStateSchema.Type = {
      error: null,
      hasMore: match.data().results.meta.pagination.hasMore,
      items: [],
      lastPage: 0,
    };

    const extraPages = yield* useMachine(
      valueMachine({
        events: {
          Append: {
            hasMore: Schema.Boolean,
            items: Schema.Array(PostWithVotesSchema),
            page: Schema.Number,
          },
          Reset: { hasMore: Schema.Boolean },
          SetError: { error: Schema.NullOr(Schema.String) },
        },
        initial: initialExtraPages,
        name: "tag-posts-extra-pages",
        on: {
          Append: (state, { hasMore, items, page }) => ({
            error: null,
            hasMore,
            items: [...state.items, ...items],
            lastPage: page,
          }),
          Reset: (_, { hasMore }) => ({
            error: null,
            hasMore,
            items: [],
            lastPage: 0,
          }),
          SetError: (state, { error }) => ({ ...state, error }),
        },
        schema: ExtraPagesStateSchema,
        task: {
          run: ({ value }) =>
            Effect.gen(function* () {
              const s = match.search();
              const nextPage = value.lastPage + 1;
              yield* searchPosts({
                includePopularTags: false,
                params: {
                  dateRange: s.dateRange ?? "all",
                  page: nextPage,
                  q: s.q ?? "",
                  randomSeed: s.randomSeed ?? 0,
                  sortBy: s.sortBy ?? "newest",
                  tags: [match.params.tag],
                  view: s.view ?? "chronological",
                },
              }).pipe(
                Effect.tap((res) =>
                  Effect.sync(() => {
                    extraPages.send.Append({
                      hasMore: res.meta.pagination.hasMore,
                      items: res.data,
                      page: nextPage,
                    });
                  }),
                ),
                Effect.catch((error) =>
                  Effect.sync(() => {
                    extraPages.send.SetError({ error: error.message });
                  }),
                ),
              );
            }),
        },
      }),
    );

    let lastSig = "";
    watch(() => {
      const sig = `${match.params.tag}:${JSON.stringify(match.search())}`;
      if (sig !== lastSig) {
        lastSig = sig;
        filters.send.Sync({ draft: makeDraft() });
        extraPages.send.Reset({
          hasMore: match.data().results.meta.pagination.hasMore,
        });
      }
    });

    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    const clearDebounce = () => {
      if (debounceTimer !== undefined) {
        clearTimeout(debounceTimer);
        debounceTimer = undefined;
      }
    };
    yield* Effect.addFinalizer(() => Effect.sync(clearDebounce));

    const scheduleAutoSearch = (q: string) => {
      clearDebounce();
      const trimmed = q.trim();
      if (trimmed.length > 2 || trimmed.length === 0) {
        debounceTimer = setTimeout(() => {
          filters.run({ replace: true });
        }, 500);
      }
    };

    const user = () => match.context().user;
    const capabilities = () => match.context().capabilities;
    const canFollow = () => {
      const caps = capabilities();
      return caps.hasMutationActor && !caps.suspended;
    };
    const followed = () => match.data().followState.followed;
    const currentView = (): DiscoveryView =>
      match.search().view ?? "chronological";
    const popularTags = () => match.data().results.meta.popularTags;
    const allPosts = () => [
      ...match.data().results.data,
      ...extraPages.value().items,
    ];
    const hasMore = () => extraPages.value().hasMore;
    const loadError = () => extraPages.value().error;

    const cardActions = (): PostCardActions => ({
      canAddToPlaylist: hasPermission({
        capabilities: capabilities(),
        permission: "playlists:edit-own",
      }),
      canReport: capabilities().hasMutationActor && !capabilities().suspended,
      onAddToPlaylist: (postId) => modals.openPlaylistModal(postId),
      onReport: (postId) => modals.openReportModal(postId),
      onShare: (postId) => {
        if (
          globalThis.window !== undefined &&
          globalThis.navigator?.clipboard !== undefined
        ) {
          const url = `${globalThis.window.location.origin}/posts/${postId}`;
          void globalThis.navigator.clipboard.writeText(url).then(
            () => toaster.push({ kind: "success", title: "Post link copied" }),
            () =>
              toaster.push({
                kind: "error",
                title: "Could not copy post link",
              }),
          );
        }
      },
    });

    return (
      <div class={pageClass}>
        <div class={mobileToggleClass}>
          <Button
            aria-expanded={mobileFiltersOpen.value}
            onClick={() => mobileFiltersOpen.send.Toggle()}
            size="sm"
            variant="outline"
          >
            <IconSlidersHorizontal size={14} />
            Filters & Popular Tags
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
            aria-label="Tag filters"
            class={[
              sidebarDesktopClass,
              () => mobileFiltersOpen.value() && sidebarMobileOpenClass,
            ]}
          >
            <form
              class={sidebarPanelClass}
              onSubmit={(event) => {
                event.preventDefault();
                clearDebounce();
                filters.run({});
              }}
            >
              <div class={searchRowClass}>
                <Input
                  aria-label="Search within tag"
                  id="search-input"
                  onInput={(event) => {
                    if (event.currentTarget instanceof HTMLInputElement) {
                      const q = event.currentTarget.value;
                      filters.send.SetQuery({ q });
                      scheduleAutoSearch(q);
                    }
                  }}
                  placeholder={`Search within #${match.params.tag}...`}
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
                  <>
                    <Field htmlFor="tag-sort-by" label="Sort by">
                      <Select
                        id="tag-sort-by"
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

                    <Field htmlFor="tag-date-range" label="Date range">
                      <Select
                        id="tag-date-range"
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
                  </>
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
            <header class={headerClass}>
              <div class={titleWrapClass}>
                <h1 class={titleClass}>#{match.params.tag}</h1>
                <p class={subtitleClass}>
                  {() => {
                    const total = match.data().results.meta.pagination.total;
                    return `${total} ${total === 1 ? "post" : "posts"} tagged #${match.params.tag}`;
                  }}
                </p>
              </div>

              {Show({
                children: () =>
                  Show({
                    children: () => (
                      <Button
                        aria-pressed={followed}
                        disabled={followAction.running}
                        onClick={() =>
                          followAction.run({
                            currentlyFollowed: followed(),
                            tagName: match.params.tag,
                          })
                        }
                        size="sm"
                        variant={followed() ? "solid" : "outline"}
                      >
                        <IconBookmark size={14} />
                        {() => (followed() ? "Following" : "Follow tag")}
                      </Button>
                    ),
                    when: canFollow,
                  }),
                fallback: (
                  <Link
                    search={{ redirect: `/posts/tags/${match.params.tag}` }}
                    to={loginRoute}
                  >
                    <Button size="sm" variant="outline">
                      Sign in to follow
                    </Button>
                  </Link>
                ),
                when: () => user() !== null,
              })}
            </header>

            <DiscoverySummary currentView={currentView} />

            {Show({
              children: (err) => (
                <Alert status="error" title="Could not load more posts">
                  <p>{err}</p>
                  <Button
                    onClick={() => extraPages.run()}
                    size="xs"
                    variant="outline"
                  >
                    Retry
                  </Button>
                </Alert>
              ),
              when: loadError,
            })}

            {Show({
              children: () => (
                <>
                  <div class={gridClass}>
                    {For({
                      children: (post) => (
                        <PostCard actions={cardActions()} post={post} />
                      ),
                      each: allPosts,
                      key: (post) => post.id,
                    })}
                  </div>

                  {Show({
                    children: () => (
                      <div class={loadMoreWrapClass}>
                        <Button
                          disabled={extraPages.running}
                          onClick={() => extraPages.run()}
                          size="md"
                          variant="outline"
                        >
                          {() =>
                            extraPages.running() ? (
                              <>
                                <Spinner size={14} />
                                Loading...
                              </>
                            ) : (
                              "Load More"
                            )
                          }
                        </Button>
                      </div>
                    ),
                    when: hasMore,
                  })}
                </>
              ),
              fallback: (
                <EmptyState
                  action={
                    <Link to={postsRoute}>
                      <Button size="sm" variant="outline">
                        Browse all posts
                      </Button>
                    </Link>
                  }
                  description="No posts found with this tag and current filters."
                  title={`No posts for #${match.params.tag}`}
                />
              ),
              when: () => allPosts().length > 0,
            })}
          </section>
        </div>

        {modals.view}
      </div>
    );
  });

export default TagPostsPage;
