/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { watch } from "sigil/signal";
import { loginRoute, postsTagRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { key } from "src/lib/api/keys";
import { PostWithVotesSchema, searchPosts } from "src/lib/api/posts";
import { setTagFollowed } from "src/lib/api/tags";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { EmptyState, Spinner } from "src/ui/feedback";
import { Input, Select } from "src/ui/field";
import { IconBookmark, IconBookmarkPlus, IconSearch } from "src/ui/icons";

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
  alignItems: "center",
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 4,
  justifyContent: "space-between",
  paddingBottom: 5,
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const titleGroupClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1,
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "3xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const metaClass = css.class({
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
  flexWrap: "wrap",
  gap: 3,
  padding: 4,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const searchGrowClass = css.class({
  flex: "1 1 0%",
  minWidth: "220px",
});

const selectWrapClass = css.class({
  minWidth: "150px",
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

const followTagMachine = valueMachine({
  name: "tag-follow-toggle",
  task: {
    input: Schema.Struct({
      followed: Schema.Boolean,
      tagName: Schema.String,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        yield* setTagFollowed({
          followed: input.followed,
          tagName: input.tagName,
        }).pipe(
          Effect.tap(() =>
            reactivity.invalidate([key("tagFollow", input.tagName)]),
          ),
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: input.followed
                  ? `Following #${input.tagName}`
                  : `Unfollowed #${input.tagName}`,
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

const queryDraftMachine = valueMachine({
  events: {
    Set: { q: Schema.String },
  },
  initial: (q: string) => q,
  name: "tag-posts-query-draft",
  on: {
    Set: (_, { q }) => q,
  },
  schema: Schema.String,
});

type TagExtraPagesState = {
  readonly extraPosts: ReadonlyArray<PostItem>;
  readonly hasMore: boolean | null;
  readonly loadedPage: number;
};

const INITIAL_TAG_EXTRA_PAGES: TagExtraPagesState = {
  extraPosts: [],
  hasMore: null,
  loadedPage: 0,
};

const tagLoadMoreMachine = valueMachine({
  events: {
    Append: {
      hasMore: Schema.Boolean,
      page: Schema.Number,
      posts: Schema.Array(PostWithVotesSchema),
    },
    Reset: {},
  },
  initial: INITIAL_TAG_EXTRA_PAGES,
  name: "tag-posts-load-more",
  on: {
    Append: (state, { hasMore, page, posts }) => {
      const seen = new Set(state.extraPosts.map((item) => item.id));
      return {
        extraPosts: [
          ...state.extraPosts,
          ...posts.filter((item) => !seen.has(item.id)),
        ],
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
  schema: Schema.Struct({
    extraPosts: Schema.Array(PostWithVotesSchema),
    hasMore: Schema.NullOr(Schema.Boolean),
    loadedPage: Schema.Number,
  }),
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

const TagFollowButton = (props: {
  readonly followed: () => boolean;
  readonly isSignedIn: () => boolean;
  readonly onToggle: () => void;
  readonly running: () => boolean;
  readonly tagName: string;
}) =>
  Show({
    children: () =>
      props.followed() ? (
        <Button
          disabled={props.running}
          onClick={props.onToggle}
          size="sm"
          variant="outline"
        >
          <IconBookmark size={15} />
          Following
        </Button>
      ) : (
        <Button
          disabled={props.running}
          onClick={props.onToggle}
          size="sm"
          variant="solid"
        >
          <IconBookmarkPlus size={15} />
          Follow #{props.tagName}
        </Button>
      ),
    fallback: (
      <Link
        search={{
          redirect: `/posts/tags/${encodeURIComponent(props.tagName)}`,
        }}
        to={loginRoute}
      >
        <Button size="sm" variant="outline">
          Sign in to follow
        </Button>
      </Link>
    ),
    when: props.isSignedIn,
  });

const TagPostsPage = (match: Route.MatchHandle<typeof postsTagRoute>) =>
  Effect.gen(function* () {
    const followAction = yield* useMachine(followTagMachine);
    const queryDraft = yield* useMachine(queryDraftMachine, {
      input: match.search().q,
    });
    const more = yield* useMachine(tagLoadMoreMachine);

    watch(() => {
      queryDraft.send.Set({ q: match.search().q });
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

    const isSignedIn = () => match.context().user !== null;
    const isFollowed = () => match.data().followState.followed;

    const allPosts = (): ReadonlyArray<PostItem> => {
      const base = match.data().results.data;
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
        : match.data().results.meta.pagination.hasMore;
    };

    const handleFilterSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      match.setSearch({ q: queryDraft.value().trim() });
    };

    const handleLoadMore = () => {
      const s = match.search();
      const extraTags = parseTags(s.tags);
      const mergedTags = Array.from(new Set([match.params.tag, ...extraTags]));
      const currentPage = Math.max(
        match.data().results.meta.pagination.currentPage,
        more.value().loadedPage,
      );
      more.run({
        dateRange: s.dateRange,
        page: currentPage + 1,
        q: s.q,
        sortBy: s.sortBy,
        tags: mergedTags,
        view: s.view,
      });
    };

    return (
      <div class={pageClass}>
        <header class={headerClass}>
          <div class={titleGroupClass}>
            <h1 class={titleClass}>#{match.params.tag}</h1>
            <span class={metaClass}>
              {() => {
                const total = match.data().results.meta.pagination.total;
                return `${total} ${total === 1 ? "post" : "posts"} tagged #${match.params.tag}`;
              }}
            </span>
          </div>

          <TagFollowButton
            followed={isFollowed}
            isSignedIn={isSignedIn}
            onToggle={() =>
              followAction.run({
                followed: !isFollowed(),
                tagName: match.params.tag,
              })
            }
            running={followAction.running}
            tagName={match.params.tag}
          />
        </header>

        <form class={filterBarClass} onSubmit={handleFilterSubmit}>
          <div class={searchGrowClass}>
            <Input
              aria-label="Filter posts within tag"
              onInput={(event) => {
                const target = event.currentTarget;
                if (target instanceof HTMLInputElement) {
                  queryDraft.send.Set({ q: target.value });
                }
              }}
              placeholder={`Search within #${match.params.tag}...`}
              type="search"
              value={queryDraft.value}
            />
          </div>

          <div class={selectWrapClass}>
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
          </div>

          <div class={selectWrapClass}>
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
          </div>

          <Button type="submit" variant="solid">
            <IconSearch size={16} />
            Filter
          </Button>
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
              action={
                <Button
                  onClick={() =>
                    match.setSearch({
                      dateRange: "all",
                      q: "",
                      sortBy: "newest",
                      tags: "",
                      view: "chronological",
                    })
                  }
                  size="sm"
                  variant="outline"
                >
                  Clear filters
                </Button>
              }
              description={`No posts matched your filters for #${match.params.tag}.`}
              title="No posts found"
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

export default TagPostsPage;
