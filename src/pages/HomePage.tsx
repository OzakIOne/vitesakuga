/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, Router, type Route } from "sigil/router";
import {
  indexRoute,
  postsRoute,
  postsTagRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { key } from "src/lib/api/keys";
import { deleteSavedSearch, saveSearch } from "src/lib/api/saved-searches";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Badge, EmptyState } from "src/ui/feedback";
import { Input } from "src/ui/field";
import { IconBookmarkPlus, IconSearch, IconTrash2 } from "src/ui/icons";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "100%",
});

const heroClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 5,
  padding: 6,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const heroTitleClass = css.class({
  color: "$tone-900",
  fontSize: "3xl",
  fontWeight: "bold",
  lineHeight: "1.2",
  _dark: {
    color: "$tone-50",
  },
});

const heroSubtitleClass = css.class({
  color: "$tone-600",
  fontSize: "base",
  _dark: {
    color: "$tone-400",
  },
});

const searchFormClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const searchInputWrapClass = css.class({
  flex: "1 1 0%",
  minWidth: "240px",
});

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const sectionHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: 2,
});

const sectionTitleClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const pillsWrapClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const tagPillClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-300",
  borderRadius: "full",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-700",
  cursor: "pointer",
  fontSize: "xs",
  fontWeight: "medium",
  paddingBlock: 1.5,
  paddingInline: 3,
  _dark: {
    backgroundColor: "$tone-800",
    borderColor: "$tone-700",
    color: "$tone-200",
  },
  _hover: {
    borderColor: "$accent-500",
    color: "$accent-600",
  },
});

const tagPillActiveClass = css.class({
  backgroundColor: "$accent-600",
  borderColor: "$accent-600",
  borderRadius: "full",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$white",
  cursor: "pointer",
  fontSize: "xs",
  fontWeight: "medium",
  paddingBlock: 1.5,
  paddingInline: 3,
});

const popularTagLinkClass = css.class({
  alignItems: "center",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: 2,
  paddingBlock: 2,
  paddingInline: 3,
  textDecoration: "none",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
    color: "$tone-100",
  },
  _hover: {
    borderColor: "$accent-500",
    color: "$accent-600",
  },
});

const savedGridClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  md: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
});

const savedCardClass = css.class({
  alignItems: "center",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
  padding: 3.5,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const savedInfoClass = css.class({
  display: "flex",
  flex: "1 1 0%",
  flexDirection: "column",
  gap: 1,
  minWidth: 0,
});

const savedNameLinkClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  textDecoration: "none",
  _dark: {
    color: "$tone-100",
  },
  _hover: {
    color: "$accent-600",
    textDecoration: "underline",
  },
});

const savedMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const saveFormClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

type HomeSearchState = {
  readonly q: string;
  readonly selectedTags: ReadonlyArray<string>;
};

const searchStateMachine = valueMachine({
  events: {
    ClearTags: {},
    SetQuery: { q: Schema.String },
    ToggleTag: { tag: Schema.String },
  },
  initial: (initialQuery: string): HomeSearchState => ({
    q: initialQuery,
    selectedTags: [],
  }),
  name: "home-search-state",
  on: {
    ClearTags: (state) => ({ ...state, selectedTags: [] }),
    SetQuery: (state, { q }) => ({ ...state, q }),
    ToggleTag: (state, { tag }) => {
      const exists = state.selectedTags.includes(tag);
      return {
        ...state,
        selectedTags: exists
          ? state.selectedTags.filter((item) => item !== tag)
          : [...state.selectedTags, tag],
      };
    },
  },
  schema: Schema.Struct({
    q: Schema.String,
    selectedTags: Schema.Array(Schema.String),
  }),
  task: {
    run: ({ value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const trimmed = value.q.trim();
        const tags = value.selectedTags.join(",");
        yield* router.navigate(postsRoute, {
          search: {
            q: trimmed,
            tags,
          },
        });
      }),
  },
});

const saveSearchMachine = valueMachine({
  events: {
    Clear: {},
    SetName: { name: Schema.String },
  },
  initial: "",
  name: "home-save-search",
  on: {
    Clear: () => "",
    SetName: (_, { name }) => name,
  },
  schema: Schema.String,
  task: {
    input: Schema.Struct({
      q: Schema.String,
      tags: Schema.Array(Schema.String),
    }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        const name = value.trim();
        if (name.length === 0) {
          toaster.push({
            kind: "warning",
            title: "Enter a name for the saved search",
          });
          return;
        }
        yield* saveSearch({
          dateRange: "all",
          name,
          q: input.q.trim(),
          sortBy: "newest",
          tags: input.tags,
        }).pipe(
          Effect.tap(() => reactivity.invalidate([key("savedSearches")])),
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: `Saved search "${name}"`,
              });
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
});

const deleteSavedSearchMachine = valueMachine({
  name: "home-delete-saved-search",
  task: {
    input: Schema.Struct({ id: Schema.Number }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        yield* deleteSavedSearch({ id: input.id }).pipe(
          Effect.tap(() => reactivity.invalidate([key("savedSearches")])),
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "info",
                title: "Saved search deleted",
              });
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
        );
      }),
  },
});

const HomePage = (match: Route.MatchHandle<typeof indexRoute>) =>
  Effect.gen(function* () {
    const search = yield* useMachine(searchStateMachine, {
      input: match.search().q,
    });
    const saveAction = yield* useMachine(saveSearchMachine);
    const deleteAction = yield* useMachine(deleteSavedSearchMachine);

    const isSignedIn = () => match.context().user !== null;

    const handleSearchSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      search.run();
    };

    const handleSaveSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      const current = search.value();
      saveAction.run({
        q: current.q,
        tags: current.selectedTags,
      });
      saveAction.send.Clear();
    };

    return (
      <div class={pageClass}>
        <section class={heroClass}>
          <div>
            <h1 class={heroTitleClass}>ViteSakuga</h1>
            <p class={heroSubtitleClass}>
              Search animation cuts, browse by technique or series tags, and
              build study playlists.
            </p>
          </div>

          <form class={searchFormClass} onSubmit={handleSearchSubmit}>
            <div class={searchInputWrapClass}>
              <Input
                aria-label="Search posts"
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    search.send.SetQuery({ q: target.value });
                  }
                }}
                placeholder="Search by title, series, animator, or description..."
                type="search"
                value={() => search.value().q}
              />
            </div>
            <Button disabled={search.running} type="submit" variant="solid">
              <IconSearch size={16} />
              Search
            </Button>
            <Link to={postsRoute}>
              <Button type="button" variant="outline">
                Browse All
              </Button>
            </Link>
          </form>

          {Show({
            children: (
              <div class={sectionClass}>
                <div class={sectionHeaderClass}>
                  <span class={savedMetaClass}>Filter by tags</span>
                  {Show({
                    children: (
                      <Button
                        onClick={() => search.send.ClearTags()}
                        size="xs"
                        variant="ghost"
                      >
                        Clear selected tags
                      </Button>
                    ),
                    when: () => search.value().selectedTags.length > 0,
                  })}
                </div>
                <div class={pillsWrapClass}>
                  {For({
                    children: (tag) => (
                      <button
                        class={() =>
                          search.value().selectedTags.includes(tag.name)
                            ? tagPillActiveClass
                            : tagPillClass
                        }
                        onClick={() =>
                          search.send.ToggleTag({ tag: tag.name })
                        }
                        type="button"
                      >
                        #{tag.name}
                      </button>
                    ),
                    each: () => match.data().allTags.slice(0, 24),
                    key: (tag) => tag.id,
                  })}
                </div>
              </div>
            ),
            when: () => match.data().allTags.length > 0,
          })}
        </section>

        <section class={sectionClass}>
          <div class={sectionHeaderClass}>
            <h2 class={sectionTitleClass}>Popular Tags</h2>
            <Link to={postsRoute}>
              <Button size="sm" variant="ghost">
                View all posts
              </Button>
            </Link>
          </div>

          {Show({
            children: (
              <div class={pillsWrapClass}>
                {For({
                  children: (tag) => (
                    <Link
                      class={popularTagLinkClass}
                      params={{ tag: tag.name }}
                      to={postsTagRoute}
                    >
                      <span>#{tag.name}</span>
                      <Badge tone="neutral">{tag.postCount}</Badge>
                    </Link>
                  ),
                  each: () => match.data().popularTags,
                  key: (tag) => tag.id,
                })}
              </div>
            ),
            fallback: (
              <EmptyState
                description="Tags will appear here as posts are uploaded."
                title="No popular tags yet"
              />
            ),
            when: () => match.data().popularTags.length > 0,
          })}
        </section>

        {Show({
          children: (
            <section class={sectionClass}>
              <div class={sectionHeaderClass}>
                <h2 class={sectionTitleClass}>Saved Searches</h2>
              </div>

              <form class={saveFormClass} onSubmit={handleSaveSubmit}>
                <div class={searchInputWrapClass}>
                  <Input
                    aria-label="Saved search name"
                    onInput={(event) => {
                      const target = event.currentTarget;
                      if (target instanceof HTMLInputElement) {
                        saveAction.send.SetName({ name: target.value });
                      }
                    }}
                    placeholder="Name this search (saves current query & selected tags)..."
                    value={saveAction.value}
                  />
                </div>
                <Button
                  disabled={saveAction.running}
                  size="md"
                  type="submit"
                  variant="outline"
                >
                  <IconBookmarkPlus size={16} />
                  Save Search
                </Button>
              </form>

              {Show({
                children: (
                  <div class={savedGridClass}>
                    {For({
                      children: (saved) => (
                        <div class={savedCardClass}>
                          <div class={savedInfoClass}>
                            <Link
                              class={savedNameLinkClass}
                              search={{
                                dateRange: saved.date_range,
                                q: saved.q,
                                sortBy: saved.sort_by,
                                tags: saved.tags.join(","),
                              }}
                              to={postsRoute}
                            >
                              {saved.name}
                            </Link>
                            <span class={savedMetaClass}>
                              {[
                                saved.q.length > 0 ? `"${saved.q}"` : null,
                                saved.tags.length > 0
                                  ? saved.tags.map((t) => `#${t}`).join(" ")
                                  : null,
                                saved.date_range !== "all"
                                  ? saved.date_range
                                  : null,
                              ]
                                .filter((part) => part !== null)
                                .join(" · ") || "All posts"}
                            </span>
                          </div>
                          <IconButton
                            aria-label={`Delete saved search ${saved.name}`}
                            disabled={deleteAction.running}
                            onClick={() => deleteAction.run({ id: saved.id })}
                            size="sm"
                            variant="ghost"
                          >
                            <IconTrash2 size={15} />
                          </IconButton>
                        </div>
                      ),
                      each: () => match.data().savedSearches,
                      key: (saved) => saved.id,
                    })}
                  </div>
                ),
                fallback: (
                  <EmptyState
                    description="Save a query or tag combination above for quick one-click access."
                    title="No saved searches yet"
                  />
                ),
                when: () => match.data().savedSearches.length > 0,
              })}
            </section>
          ),
          when: isSignedIn,
        })}
      </div>
    );
  });

export default HomePage;
