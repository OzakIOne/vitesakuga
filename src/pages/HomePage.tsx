/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import {
  indexRoute,
  loginRoute,
  postsRoute,
  postsTagRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { key } from "src/lib/api/keys";
import { deleteSavedSearch, saveSearch } from "src/lib/api/saved-searches";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { EmptyState } from "src/ui/feedback";
import { Field, Input } from "src/ui/field";
import { IconBookmark, IconSearch, IconTrash2 } from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";
import { TagCombobox } from "src/ui/search-controls";

const pageClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: 8,
  justifyContent: "center",
  marginInline: "auto",
  maxWidth: "4xl",
  minHeight: "calc(100dvh - 3.5rem)",
  paddingBlock: 12,
  paddingInline: 4,
  width: "full",
});

const heroHeaderClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  maxWidth: "xl",
  textAlign: "center",
  width: "full",
});

const titleClass = css.class({
  color: "$tone-950",
  fontSize: "4xl",
  fontWeight: "bold",
  letterSpacing: "tight",
  lineHeight: "tight",
  sm: {
    fontSize: "5xl",
  },
  _dark: {
    color: "$white",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "base",
  _dark: {
    color: "$tone-400",
  },
});

const searchBoxCardClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
  maxWidth: "xl",
  width: "full",
});

const searchRowClass = css.class({
  display: "flex",
  gap: 2,
  width: "full",
});

const searchInputWrapClass = css.class({
  flex: "1",
});

const savedActionsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
  justifyContent: "space-between",
});

const savedActionsGroupClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const loginPromptLinkClass = css.class({
  color: "$accent-600",
  fontSize: "xs",
  fontWeight: "medium",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

const popularSectionClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: 3,
  maxWidth: "md",
  width: "full",
});

const popularTitleClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  fontWeight: "semibold",
  letterSpacing: "wide",
  textTransform: "uppercase",
  _dark: {
    color: "$tone-400",
  },
});

const popularListClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
  justifyContent: "center",
});

const popularTagClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-700",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: 1.5,
  paddingBlock: 1,
  paddingInline: 2.5,
  textDecoration: "none",
  transition: "colors",
  _hover: {
    backgroundColor: "$accent-100",
    color: "$accent-700",
  },
  _dark: {
    backgroundColor: "$tone-800",
    color: "$tone-300",
    _hover: {
      backgroundColor: "$accent-950",
      color: "$accent-300",
    },
  },
});

const tagCountClass = css.class({
  color: "$tone-500",
  fontVariantNumeric: "tabular-nums",
  _dark: {
    color: "$tone-400",
  },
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
  paddingBlock: 2.5,
  paddingInline: 3,
  _dark: {
    borderColor: "$tone-800",
  },
});

const savedLinkClass = css.class({
  color: "$tone-900",
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: 0.5,
  textDecoration: "none",
  _hover: {
    color: "$accent-600",
  },
  _dark: {
    color: "$tone-100",
    _hover: {
      color: "$accent-400",
    },
  },
});

const savedNameClass = css.class({
  fontSize: "sm",
  fontWeight: "semibold",
});

const savedMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const modalActionsClass = css.class({
  display: "flex",
  gap: 2,
  justifyContent: "flex-end",
});

type HomeSearchState = {
  readonly q: string;
  readonly selectedTags: ReadonlyArray<string>;
  readonly tagFilter: string;
};

const homeSearchMachine = valueMachine({
  events: {
    AddTag: { tag: Schema.String },
    ClearTags: {},
    RemoveTag: { tag: Schema.String },
    SetQuery: { q: Schema.String },
    SetTagFilter: { tagFilter: Schema.String },
  },
  initial: (initialQuery: string): HomeSearchState => ({
    q: initialQuery,
    selectedTags: [],
    tagFilter: "",
  }),
  name: "home-search-state",
  on: {
    AddTag: (state, { tag }) =>
      state.selectedTags.includes(tag)
        ? state
        : { ...state, selectedTags: [...state.selectedTags, tag] },
    ClearTags: (state) => ({ ...state, selectedTags: [] }),
    RemoveTag: (state, { tag }) => ({
      ...state,
      selectedTags: state.selectedTags.filter((item) => item !== tag),
    }),
    SetQuery: (state, { q }) => ({ ...state, q }),
    SetTagFilter: (state, { tagFilter }) => ({ ...state, tagFilter }),
  },
  schema: Schema.Struct({
    q: Schema.String,
    selectedTags: Schema.Array(Schema.String),
    tagFilter: Schema.String,
  }),
  task: {
    input: Schema.Struct({
      replace: Schema.optional(Schema.Boolean),
    }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const trimmed = value.q.trim();
        const tags = value.selectedTags.join(",");
        const search = {
          q: trimmed,
          tags,
        };
        if (input.replace) {
          yield* router.navigate(postsRoute, { replace: true, search });
        } else {
          yield* router.navigate(postsRoute, { search });
        }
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
  events: {},
  initial: 0,
  name: "home-delete-saved-search",
  schema: Schema.Number,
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
                title: "Deleted saved search",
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

const dialogToggleMachine = (name: string) =>
  valueMachine({
    events: {
      Close: {},
      Open: {},
    },
    initial: false,
    name,
    on: {
      Close: () => false,
      Open: () => true,
    },
    schema: Schema.Boolean,
  });

const HomePage = (match: Route.MatchHandle<typeof indexRoute>) =>
  Effect.gen(function* () {
    const searchState = yield* useMachine(homeSearchMachine, {
      input: match.search().q ?? "",
    });
    const saveForm = yield* useMachine(saveSearchMachine);
    const deleteAction = yield* useMachine(deleteSavedSearchMachine);
    const saveDialog = yield* useMachine(
      dialogToggleMachine("home-save-search-dialog"),
    );
    const listDialog = yield* useMachine(
      dialogToggleMachine("home-saved-searches-dialog"),
    );

    const user = () => match.context().user;
    const canSave = () => {
      const caps = match.context().capabilities;
      return caps.hasMutationActor && !caps.suspended;
    };
    const popularTags = () => match.data().popularTags;
    const allTags = () => match.data().allTags;
    const savedSearches = () => match.data().savedSearches;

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
      if (trimmed.length > 2) {
        debounceTimer = setTimeout(() => {
          searchState.run({ replace: true });
        }, 500);
      }
    };

    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      clearDebounce();
      searchState.run({});
    };

    const handleSaveSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      const current = searchState.value();
      saveForm.run({ q: current.q, tags: [...current.selectedTags] });
      saveForm.send.Clear();
      saveDialog.send.Close();
    };

    return (
      <div class={pageClass}>
        <header class={heroHeaderClass}>
          <h1 class={titleClass}>ViteSakuga</h1>
          <p class={subtitleClass}>
            An animation reference archive for browsing and sharing sakuga.
          </p>
        </header>

        <form class={searchBoxCardClass} onSubmit={handleSubmit}>
          <div class={searchRowClass}>
            <div class={searchInputWrapClass}>
              <Input
                aria-label="Search posts"
                id="search-input"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    const value = event.currentTarget.value;
                    searchState.send.SetQuery({ q: value });
                    scheduleAutoSearch(value);
                  }
                }}
                placeholder="Search sakuga cuts, series, animators..."
                value={() => searchState.value().q}
              />
            </div>
            <Button size="md" type="submit" variant="solid">
              <IconSearch size={16} />
              Search
            </Button>
          </div>

          <TagCombobox
            allTags={allTags}
            inputValue={() => searchState.value().tagFilter}
            onAddTag={(tag) => {
              searchState.send.AddTag({ tag });
              searchState.run({});
            }}
            onInputChange={(tagFilter) =>
              searchState.send.SetTagFilter({ tagFilter })
            }
            onRemoveTag={(tag) => searchState.send.RemoveTag({ tag })}
            placeholder="Filter by tag..."
            selectedTags={() => searchState.value().selectedTags}
          />

          <div class={savedActionsRowClass}>
            <div class={savedActionsGroupClass}>
              <Link to={postsRoute}>
                <Button size="xs" variant="outline">
                  Browse All
                </Button>
              </Link>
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
                          <IconBookmark size={14} />
                          Save search
                        </Button>
                      ),
                      when: canSave,
                    })}
                    <Button
                      onClick={() => listDialog.send.Open()}
                      size="xs"
                      variant="ghost"
                    >
                      {() => `Saved searches (${savedSearches().length})`}
                    </Button>
                  </>
                ),
                fallback: (
                  <Link class={loginPromptLinkClass} to={loginRoute}>
                    Log in to save
                  </Link>
                ),
                when: () => user() !== null,
              })}
            </div>
          </div>
        </form>

        {Show({
          children: () => (
            <section aria-label="Popular tags" class={popularSectionClass}>
              <h2 class={popularTitleClass}>Popular tags</h2>
              <div class={popularListClass}>
                {For({
                  children: (tag) => (
                    <Link
                      class={popularTagClass}
                      params={{ tag: tag.name }}
                      to={postsTagRoute}
                    >
                      <span>#{tag.name}</span>
                      <span class={tagCountClass}>{tag.postCount}</span>
                    </Link>
                  ),
                  each: popularTags,
                  key: (tag) => tag.name,
                })}
              </div>
            </section>
          ),
          when: () => popularTags().length > 0,
        })}

        <DialogModal
          onClose={() => saveDialog.send.Close()}
          open={saveDialog.value}
          size="sm"
          title="Save this search"
        >
          <form class={savedListClass} onSubmit={handleSaveSubmit}>
            <Field
              htmlFor="home-saved-search-name"
              label="Search name"
              required
            >
              <Input
                id="home-saved-search-name"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    saveForm.send.SetName({ name: event.currentTarget.value });
                  }
                }}
                placeholder="e.g. Smear frames"
                required
                value={saveForm.value}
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
                loading={saveForm.running}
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
          onClose={() => listDialog.send.Close()}
          open={listDialog.value}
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
                        onClick={() => listDialog.send.Close()}
                        search={{
                          dateRange: saved.date_range,
                          q: saved.q,
                          sortBy: saved.sort_by,
                          tags: saved.tags.join(","),
                        }}
                        to={postsRoute}
                      >
                        <span class={savedNameClass}>{saved.name}</span>
                        <span class={savedMetaClass}>
                          {[
                            saved.q.length > 0 ? `"${saved.q}"` : null,
                            saved.tags.length > 0
                              ? saved.tags.map((t) => `#${t}`).join(" ")
                              : null,
                          ]
                            .filter((part): part is string => part !== null)
                            .join(" · ") || "All posts"}
                        </span>
                      </Link>
                      <IconButton
                        aria-label={`Delete saved search ${saved.name}`}
                        disabled={deleteAction.running}
                        onClick={() => deleteAction.run({ id: saved.id })}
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
                description="Save a query or tag combination to jump back to it anytime."
                size="compact"
                title="No saved searches yet"
                titleAs="p"
              />
            ),
            when: () => savedSearches().length > 0,
          })}
        </DialogModal>
      </div>
    );
  });

export default HomePage;
