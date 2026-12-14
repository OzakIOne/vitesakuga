/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import type { Route } from "sigil/router";
import { watch } from "sigil/signal";
import { postsRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { PostWithVotesSchema, searchPosts } from "src/lib/api/posts";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { EmptyState, Spinner } from "src/ui/feedback";
import { Input, Select } from "src/ui/field";
import { IconSearch, IconX } from "src/ui/icons";

import { PostCard } from "./PostCard";

type PostItem = Schema.Schema.Type<typeof PostWithVotesSchema>;

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "100%",
});

const headerClass = css.class({
  alignItems: "baseline",
  display: "flex",
  flexWrap: "wrap",
  gap: 3,
  justifyContent: "space-between",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "3xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const countClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const filterBarClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 3,
  padding: 4,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const filterRowClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  md: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
  },
});

const searchRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const searchGrowClass = css.class({
  flex: "1 1 0%",
  minWidth: "220px",
});

const chipsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const chipClass = css.class({
  alignItems: "center",
  backgroundColor: "$accent-50",
  borderColor: "$accent-200",
  borderRadius: "full",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$accent-700",
  cursor: "pointer",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: 1.5,
  paddingBlock: 1,
  paddingInline: 2.5,
  _dark: {
    backgroundColor: "$accent-950/40",
    borderColor: "$accent-800",
    color: "$accent-300",
  },
});

const gridClass = css.class({
  display: "grid",
  gap: 4,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  xl: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const loadMoreWrapClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "center",
  paddingTop: 2,
});

const parseTags = (raw: string): ReadonlyArray<string> =>
  raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const discoveryViewSchema = Schema.Literals([
  "chronological",
  "trending",
  "most-liked",
  "followed-tags",
  "under-seen",
  "random-study",
]);

type DiscoveryView = Schema.Schema.Type<typeof discoveryViewSchema>;

const isDiscoveryView = (value: string): value is DiscoveryView =>
  value === "chronological" ||
  value === "trending" ||
  value === "most-liked" ||
  value === "followed-tags" ||
  value === "under-seen" ||
  value === "random-study";

const DISCOVERY_VIEW_LABELS = {
  chronological: "Chronological",
  "followed-tags": "Followed tags",
  "most-liked": "Most liked",
  "random-study": "Random study",
  trending: "Trending",
  "under-seen": "Under-seen",
} satisfies Record<DiscoveryView, string>;

const filterDraftMachine = valueMachine({
  events: {
    SetQuery: { q: Schema.String },
    SetTagsText: { tagsText: Schema.String },
    Sync: { q: Schema.String, tagsText: Schema.String },
  },
  initial: (input: { readonly q: string; readonly tagsText: string }) => input,
  name: "posts-filter-draft",
  on: {
    SetQuery: (state, { q }) => ({ ...state, q }),
    SetTagsText: (state, { tagsText }) => ({ ...state, tagsText }),
    Sync: (_, { q, tagsText }) => ({ q, tagsText }),
  },
  schema: Schema.Struct({
    q: Schema.String,
    tagsText: Schema.String,
  }),
});

const ExtraPagesStateSchema = Schema.Struct({
  extraPosts: Schema.Array(PostWithVotesSchema),
  hasMore: Schema.NullOr(Schema.Boolean),
  loadedPage: Schema.Number,
});

type ExtraPagesState = {
  readonly extraPosts: ReadonlyArray<PostItem>;
  readonly hasMore: boolean | null;
  readonly loadedPage: number;
};

const INITIAL_EXTRA_PAGES: ExtraPagesState = {
  extraPosts: [],
  hasMore: null,
  loadedPage: 0,
};

const loadMoreMachine = valueMachine({
  events: {
    Append: {
      hasMore: Schema.Boolean,
      page: Schema.Number,
      posts: Schema.Array(PostWithVotesSchema),
    },
    Reset: {},
  },
  initial: INITIAL_EXTRA_PAGES,
  name: "posts-load-more",
  on: {
    Append: (state, { hasMore, page, posts }) => {
      const seen = new Set(state.extraPosts.map((item) => item.id));
      const merged = [
        ...state.extraPosts,
        ...posts.filter((item) => !seen.has(item.id)),
      ];
      return {
        extraPosts: merged,
        hasMore,
        loadedPage: page,
      };
    },
    Reset: () => ({
      extraPosts: [],
      hasMore: null,
      loadedPage: 0,
    }),
  },
  schema: ExtraPagesStateSchema,
  task: {
    input: Schema.Struct({
      dateRange: Schema.Literals(["all", "today", "week", "month"]),
      page: Schema.Number,
      q: Schema.String,
      sortBy: Schema.Literals(["newest", "oldest"]),
      tags: Schema.Array(Schema.String),
      view: discoveryViewSchema,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        return yield* searchPosts({
          includePopularTags: false,
          params: {
            dateRange: input.dateRange,
            page: input.page,
            q: input.q,
            randomSeed: 0,
            sortBy: input.sortBy,
            tags: input.tags,
            view: input.view,
          },
        }).pipe(
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Failed to load more posts",
              });
              return null;
            }),
          ),
        );
      }),
  },
});

const PostsPage = (match: Route.MatchHandle<typeof postsRoute>) =>
  Effect.gen(function* () {
    const draft = yield* useMachine(filterDraftMachine, {
      input: {
        q: match.search().q,
        tagsText: match.search().tags,
      },
    });
    const more = yield* useMachine(loadMoreMachine);

    watch(() => {
      const s = match.search();
      draft.send.Sync({ q: s.q, tagsText: s.tags });
    });

    watch(() => {
      void match.data();
      more.send.Reset();
    });

    watch(() => {
      const result = more.result();
      if (result !== undefined && result !== null) {
        more.send.Append({
          hasMore: result.meta.pagination.hasMore,
          page: result.meta.pagination.currentPage,
          posts: result.data,
        });
        more.reset();
      }
    });

    const activeTags = () => parseTags(match.search().tags);

    const allPosts = (): ReadonlyArray<PostItem> => {
      const base = match.data().data;
      const extra = more.value().extraPosts;
      if (extra.length === 0) {
        return base;
      }
      const seen = new Set(base.map((item) => item.id));
      return [...base, ...extra.filter((item) => !seen.has(item.id))];
    };

    const hasMore = (): boolean => {
      const override = more.value().hasMore;
      return override !== null
        ? override
        : match.data().meta.pagination.hasMore;
    };

    const hasActiveFilters = () => {
      const s = match.search();
      return (
        s.q.trim().length > 0 ||
        parseTags(s.tags).length > 0 ||
        s.dateRange !== "all" ||
        s.sortBy !== "newest" ||
        s.view !== "chronological"
      );
    };

    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      const current = draft.value();
      match.setSearch({
        q: current.q.trim(),
        tags: parseTags(current.tagsText).join(","),
      });
    };

    const handleClearAll = () => {
      match.setSearch({
        dateRange: "all",
        q: "",
        sortBy: "newest",
        tags: "",
        view: "chronological",
      });
    };

    const removeTag = (tagToRemove: string) => {
      const next = activeTags().filter((item) => item !== tagToRemove);
      match.setSearch({ tags: next.join(",") });
    };

    const handleLoadMore = () => {
      const s = match.search();
      const currentPage = Math.max(
        match.data().meta.pagination.currentPage,
        more.value().loadedPage,
      );
      more.run({
        dateRange: s.dateRange,
        page: currentPage + 1,
        q: s.q,
        sortBy: s.sortBy,
        tags: parseTags(s.tags),
        view: s.view,
      });
    };

    return (
      <div class={pageClass}>
        <header class={headerClass}>
          <h1 class={titleClass}>Browse Posts</h1>
          <span class={countClass}>
            {() => {
              const total = match.data().meta.pagination.total;
              return `${total} ${total === 1 ? "result" : "results"}`;
            }}
          </span>
        </header>

        <form class={filterBarClass} onSubmit={handleSubmit}>
          <div class={searchRowClass}>
            <div class={searchGrowClass}>
              <Input
                aria-label="Search posts"
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    draft.send.SetQuery({ q: target.value });
                  }
                }}
                placeholder="Search titles, series, descriptions..."
                type="search"
                value={() => draft.value().q}
              />
            </div>
            <div class={searchGrowClass}>
              <Input
                aria-label="Filter tags"
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    draft.send.SetTagsText({ tagsText: target.value });
                  }
                }}
                placeholder="Tags (comma-separated, e.g. effects,smears)"
                value={() => draft.value().tagsText}
              />
            </div>
            <Button type="submit" variant="solid">
              <IconSearch size={16} />
              Apply
            </Button>
          </div>

          <div class={filterRowClass}>
            <Select
              aria-label="Date range"
              onChange={(event) => {
                const target = event.currentTarget;
                if (
                  target instanceof HTMLSelectElement &&
                  (target.value === "all" ||
                    target.value === "today" ||
                    target.value === "week" ||
                    target.value === "month")
                ) {
                  match.setSearch({ dateRange: target.value });
                }
              }}
              value={() => match.search().dateRange}
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
            </Select>

            <Select
              aria-label="Sort order"
              onChange={(event) => {
                const target = event.currentTarget;
                if (
                  target instanceof HTMLSelectElement &&
                  (target.value === "newest" || target.value === "oldest")
                ) {
                  match.setSearch({ sortBy: target.value });
                }
              }}
              value={() => match.search().sortBy}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </Select>

            <Select
              aria-label="Feed view"
              onChange={(event) => {
                const target = event.currentTarget;
                if (
                  target instanceof HTMLSelectElement &&
                  isDiscoveryView(target.value)
                ) {
                  match.setSearch({ view: target.value });
                }
              }}
              value={() => match.search().view}
            >
              <option value="chronological">Chronological</option>
              <option value="trending">Trending</option>
              <option value="most-liked">Most liked</option>
              <option value="followed-tags">Followed tags</option>
              <option value="under-seen">Under-seen</option>
              <option value="random-study">Random study</option>
            </Select>
          </div>

          {Show({
            children: (
              <div class={chipsRowClass}>
                {Show({
                  children: (
                    <button
                      class={chipClass}
                      onClick={() => match.setSearch({ q: "" })}
                      type="button"
                    >
                      {() => `Query: "${match.search().q}"`}
                      <IconX size={12} />
                    </button>
                  ),
                  when: () => match.search().q.trim().length > 0,
                })}

                {For({
                  children: (tag) => (
                    <button
                      class={chipClass}
                      onClick={() => removeTag(tag)}
                      type="button"
                    >
                      #{tag}
                      <IconX size={12} />
                    </button>
                  ),
                  each: activeTags,
                  key: (tag) => tag,
                })}

                {Show({
                  children: (
                    <button
                      class={chipClass}
                      onClick={() => match.setSearch({ dateRange: "all" })}
                      type="button"
                    >
                      {() => `Date: ${match.search().dateRange}`}
                      <IconX size={12} />
                    </button>
                  ),
                  when: () => match.search().dateRange !== "all",
                })}

                {Show({
                  children: (
                    <button
                      class={chipClass}
                      onClick={() => match.setSearch({ sortBy: "newest" })}
                      type="button"
                    >
                      {() => `Sort: ${match.search().sortBy}`}
                      <IconX size={12} />
                    </button>
                  ),
                  when: () => match.search().sortBy !== "newest",
                })}

                {Show({
                  children: (
                    <button
                      class={chipClass}
                      onClick={() => match.setSearch({ view: "chronological" })}
                      type="button"
                    >
                      {() =>
                        `View: ${DISCOVERY_VIEW_LABELS[match.search().view]}`
                      }
                      <IconX size={12} />
                    </button>
                  ),
                  when: () => match.search().view !== "chronological",
                })}

                <Button onClick={handleClearAll} size="xs" variant="ghost">
                  Clear all
                </Button>
              </div>
            ),
            when: hasActiveFilters,
          })}
        </form>

        {Show({
          children: (
            <div class={gridClass}>
              {For({
                children: (post) => <PostCard post={post} />,
                each: allPosts,
                key: (post) => post.id,
              })}
            </div>
          ),
          fallback: (
            <EmptyState
              action={Show({
                children: (
                  <Button onClick={handleClearAll} size="sm" variant="outline">
                    Reset filters
                  </Button>
                ),
                when: hasActiveFilters,
              })}
              description="Try adjusting your search query, tags, or date range."
              title="No matching posts"
            />
          ),
          when: () => allPosts().length > 0,
        })}

        {Show({
          children: (
            <div class={loadMoreWrapClass}>
              <Button
                disabled={more.running}
                onClick={handleLoadMore}
                variant="outline"
              >
                {Show({
                  children: <Spinner size={14} />,
                  when: more.running,
                })}
                {() => (more.running() ? "Loading..." : "Load More")}
              </Button>
            </div>
          ),
          when: hasMore,
        })}
      </div>
    );
  });

export default PostsPage;
