import { Router, Subscription } from "@effect/ui";
import { Button, Combobox, Input } from "@effect/ui-kit";
import { Html } from "@effect/ui/html";
import { Duration, Effect, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import {
  DeleteSavedSearch,
  SaveSearch,
} from "src/features/effect-ui/home-commands";
import {
  AllTags,
  type PopularTag,
  PopularTags,
  type PopularTagsUnavailable,
  type SavedSearch,
  SavedSearches,
  Session,
} from "src/features/effect-ui/home-data";
import { HomeEvents, HomeMessage } from "src/features/effect-ui/home-messages";
import { HomeRoute } from "src/features/effect-ui/routes";
import { MAX_SEARCH_QUERY_LENGTH } from "src/lib/search/search-limits";

export { HomeEvents, HomeMessage } from "src/features/effect-ui/home-messages";
export type {
  HomeSavedSearchRequest,
  HomeSearchRequest,
} from "src/features/effect-ui/home-messages";

type HomeMessageType = typeof HomeMessage.Type;

const HomeDef = Html.component({
  name: "HomePage",
  props: Schema.Struct({ route: HomeRoute }),
  model: Schema.Struct({
    queryDraft: Schema.String.pipe(
      Schema.check(Schema.isMaxLength(MAX_SEARCH_QUERY_LENGTH)),
    ),
    route: HomeRoute,
    saveDialogOpen: Schema.Boolean,
    saveError: Schema.NullOr(Schema.String),
    saveName: Schema.String,
    savePending: Schema.Boolean,
    savedDialogOpen: Schema.Boolean,
    savedSearchError: Schema.NullOr(Schema.String),
    searchPending: Schema.Boolean,
    searchRevision: Schema.Number,
    selectedTags: Schema.Array(Schema.String),
    tagInput: Schema.String,
    tagPickerOpen: Schema.Boolean,
  }),
  message: HomeMessage,
  events: HomeEvents,
  queries: {
    allTags: { args: () => ({}), query: AllTags },
    popularTags: { args: () => ({}), query: PopularTags },
    savedSearches: {
      args: ({ queries }) =>
        AsyncResult.isSuccess(queries.session) &&
        queries.session.value.actorId !== null
          ? {}
          : undefined,
      query: SavedSearches,
    },
    session: { args: () => ({}), query: Session },
  },
});

const secondaryButtonClass =
  "cursor-pointer rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors duration-150 hover:bg-gray-50 active:scale-[0.98] dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800";

const popularTagsView = (
  h: Html.H<HomeMessageType>,
  result: AsyncResult.AsyncResult<
    ReadonlyArray<PopularTag>,
    PopularTagsUnavailable
  >,
) =>
  AsyncResult.match(result, {
    onFailure: () =>
      h.div
        .class("rounded-md bg-gray-50 p-4 dark:bg-gray-900")
        .children(
          h.p
            .class("font-semibold text-gray-900 dark:text-gray-100")
            .children("Tags are unavailable"),
          h.p
            .class("mt-1 text-sm text-gray-600 dark:text-gray-400")
            .children("Try reloading the page."),
        ),
    onInitial: () =>
      h.div
        .class("rounded-md bg-gray-50 p-4 dark:bg-gray-900")
        .children(
          h.p
            .class("text-sm text-gray-600 dark:text-gray-400")
            .children("Loading tags…"),
        ),
    onSuccess: ({ value: popularTags }) =>
      popularTags.length === 0
        ? h.div
            .class("rounded-md bg-gray-50 p-4 dark:bg-gray-900")
            .children(
              h.p
                .class("font-semibold text-gray-900 dark:text-gray-100")
                .children("No tags found"),
              h.p
                .class("mt-1 text-sm text-gray-600 dark:text-gray-400")
                .children("Tags will appear as posts are added."),
            )
        : h.ul.class("flex list-none flex-wrap gap-2 p-0").children(
            popularTags.map((tag) =>
              h.li.key(String(tag.id)).children(
                h.a
                  .attr("href", `/posts/tags/${encodeURIComponent(tag.name)}`)
                  .on("click", HomeMessage.ClickedTag({ name: tag.name }), {
                    preventDefault: true,
                  })
                  .class(
                    "cursor-pointer rounded-full border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors duration-150 hover:bg-gray-50 active:scale-[0.98] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800",
                  )
                  .children(`${tag.name} (${tag.postCount})`),
              ),
            ),
          ),
  });

const savedSearchesList = (
  h: Html.H<HomeMessageType>,
  result: AsyncResult.AsyncResult<ReadonlyArray<SavedSearch>, never>,
  error: string | null,
) =>
  h.div.children(
    error !== null &&
      h.p
        .attr("role", "alert")
        .class("mb-2 text-sm text-red-600")
        .children(error),
    AsyncResult.match(result, {
      onFailure: () =>
        h.p
          .class("text-sm text-gray-600 dark:text-gray-400")
          .children("Saved searches are unavailable."),
      onInitial: () =>
        h.p
          .class("text-sm text-gray-600 dark:text-gray-400")
          .children("Loading saved searches…"),
      onSuccess: ({ value: savedSearches }) =>
        savedSearches.length === 0
          ? h.p
              .class("text-sm text-gray-600 dark:text-gray-400")
              .children("No saved searches yet.")
          : h.ul.class("flex list-none flex-col gap-2 p-0").children(
              savedSearches.map((savedSearch) =>
                h.li
                  .key(String(savedSearch.id))
                  .class("flex items-center justify-between gap-2")
                  .children(
                    h.button
                      .attr("type", "button")
                      .class(secondaryButtonClass)
                      .on(
                        "click",
                        HomeMessage.ClickedSavedSearch({
                          dateRange: savedSearch.date_range,
                          name: savedSearch.name,
                          q: savedSearch.q,
                          savedSearchId: savedSearch.id,
                          sortBy: savedSearch.sort_by,
                          tags: savedSearch.tags,
                        }),
                      )
                      .children(savedSearch.name),
                    h.button
                      .attr("type", "button")
                      .attr("aria-label", `Delete ${savedSearch.name}`)
                      .class(
                        "cursor-pointer rounded-md px-2 py-1 text-sm text-red-600 hover:bg-red-50",
                      )
                      .on(
                        "click",
                        HomeMessage.ClickedDeleteSavedSearch({
                          id: savedSearch.id,
                        }),
                      )
                      .children("Delete"),
                  ),
              ),
            ),
    }),
  );

const saveSearchActions = (
  h: Html.H<HomeMessageType>,
  session: AsyncResult.AsyncResult<
    { readonly actorId: string | null; readonly hasMutationActor: boolean },
    never
  >,
) =>
  AsyncResult.match(session, {
    onFailure: () => null,
    onInitial: () => null,
    onSuccess: ({ value }) =>
      value.actorId === null
        ? h.a
            .attr("href", "/login")
            .class(secondaryButtonClass)
            .children("Log in to save")
        : h.div.class("flex flex-wrap items-center gap-2").children(
            Button(h, {
              props: { type: "button" },
              onPress: HomeMessage.OpenedSavedSearches(),
            })
              .class(secondaryButtonClass)
              .children("Saved searches"),
            value.hasMutationActor &&
              Button(h, {
                props: { type: "button" },
                onPress: HomeMessage.OpenedSaveSearch(),
              })
                .class(secondaryButtonClass)
                .children("Save search"),
          ),
  });

const saveSearchDialog = (
  h: Html.H<HomeMessageType>,
  model: {
    readonly saveDialogOpen: boolean;
    readonly saveError: string | null;
    readonly saveName: string;
    readonly savePending: boolean;
  },
) =>
  h.dialog
    .attr("aria-label", "Save this search")
    .modal(model.saveDialogOpen)
    .on("cancel", HomeMessage.ClosedSaveSearch())
    .children(
      h.form
        .class("flex flex-col gap-3 p-4")
        .on("submit", HomeMessage.SubmittedSaveSearch())
        .children(
          h.h2.class("text-lg font-semibold").children("Save this search"),
          Input(h, {
            props: { value: model.saveName },
            onUpdate: ({ value }) =>
              HomeMessage.UpdatedSavedSearchName({ name: value }),
          })
            .attr("aria-label", "Saved search name")
            .attr("placeholder", "My favorite action scenes")
            .class(
              "rounded-md border border-gray-300 px-3 py-2 dark:border-gray-700 dark:bg-gray-950",
            ),
          model.saveError !== null &&
            h.p
              .attr("role", "alert")
              .class("text-sm text-red-600")
              .children(model.saveError),
          h.div.class("flex justify-end gap-2").children(
            Button(h, {
              props: { type: "button" },
              onPress: HomeMessage.ClosedSaveSearch(),
            })
              .class(secondaryButtonClass)
              .children("Cancel"),
            Button(h, { props: { type: "submit" } })
              .class(
                "cursor-pointer rounded-md bg-gray-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-gray-900",
              )
              .children(model.savePending ? "Saving…" : "Save"),
          ),
        ),
    );

const savedSearchesDialog = (
  h: Html.H<HomeMessageType>,
  model: {
    readonly savedDialogOpen: boolean;
    readonly savedSearchError: string | null;
  },
  result: AsyncResult.AsyncResult<ReadonlyArray<SavedSearch>, never>,
) =>
  h.dialog
    .attr("aria-label", "Saved searches")
    .modal(model.savedDialogOpen)
    .on("cancel", HomeMessage.ClosedSavedSearches())
    .children(
      h.div.class("flex flex-col gap-3 p-4").children(
        h.h2.class("text-lg font-semibold").children("Saved searches"),
        savedSearchesList(h, result, model.savedSearchError),
        h.div.class("flex justify-end").children(
          Button(h, {
            props: { type: "button" },
            onPress: HomeMessage.ClosedSavedSearches(),
          })
            .class(secondaryButtonClass)
            .children("Close"),
        ),
      ),
    );

type TagItem = { readonly label: string; readonly value: string };

const tagListSchema = Schema.Array(Schema.String);

const tagFilterView = (
  h: Html.H<HomeMessageType>,
  model: {
    readonly selectedTags: ReadonlyArray<string>;
    readonly tagInput: string;
    readonly tagPickerOpen: boolean;
  },
  items: ReadonlyArray<TagItem>,
) => {
  const tagsOf = (
    value: string | ReadonlyArray<string> | null,
  ): ReadonlyArray<string> => {
    if (value === null) return [];
    return Schema.is(tagListSchema)(value) ? [...value] : [value];
  };

  return h.section.class("mt-4 w-full max-w-xl").children(
    h.h2
      .class("mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300")
      .children("Filter by Tags"),
    Combobox(h, {
      props: {
        filter: "contains",
        inputValue: model.tagInput,
        items,
        multiple: true,
        name: "tags",
        open: model.tagPickerOpen,
        openOnInputClick: true,
        placeholder: "Select tags to filter…",
        value: model.selectedTags,
      },
      onEmit: {
        Highlighted: () => undefined,
        Picked: ({ value }) =>
          HomeMessage.PickedTagFilter({ tags: tagsOf(value) }),
        RequestedClose: () => HomeMessage.RequestedCloseTagPicker(),
        RequestedInputValue: ({ inputValue }) =>
          HomeMessage.RequestedInputValueTagFilter({ text: inputValue }),
        RequestedOpen: () => HomeMessage.RequestedOpenTagPicker(),
        Settled: () => undefined,
      },
      view: (combobox) =>
        h.div.class("flex flex-col gap-2").children(
          combobox
            .chips(
              h.div.class(
                "flex flex-wrap items-center gap-1 rounded-md border border-gray-300 bg-white p-1 dark:border-gray-700 dark:bg-gray-950",
              ),
            )
            .children(
              ...combobox.selectedItems.map(({ label, value }) =>
                combobox
                  .chip({
                    element: h.div.class(
                      "inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-sm dark:bg-gray-800",
                    ),
                    value,
                  })
                  .children(
                    label,
                    combobox
                      .chipRemove({
                        element: h.button
                          .attr("type", "button")
                          .attr("aria-label", `Remove ${label}`)
                          .class("cursor-pointer text-gray-500"),
                        value,
                      })
                      .children("×"),
                  ),
              ),
              combobox.input(
                h.input
                  .attr("aria-label", "Filter by tags")
                  .attr("placeholder", "Select tags to filter…")
                  .class(
                    "min-w-40 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none",
                  ),
              ),
            ),
          model.tagPickerOpen &&
            combobox
              .popup(
                h.div.class(
                  "rounded-md border border-gray-300 bg-white p-1 shadow-sm dark:border-gray-700 dark:bg-gray-900",
                ),
              )
              .children(
                combobox
                  .empty(h.div.class("px-2 py-1 text-sm text-gray-500"))
                  .children("No tags found"),
                combobox.list(h.div).children(
                  ...combobox.items.map(({ label, value }) =>
                    combobox
                      .item({
                        element: h.div.class(
                          "cursor-pointer rounded px-2 py-1 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800",
                        ),
                        value,
                      })
                      .children(label),
                  ),
                ),
              ),
        ),
    }),
  );
};

const homeView = HomeDef.view((h, model) => {
  const allTagItems: ReadonlyArray<TagItem> = AsyncResult.match(
    h.queries.allTags,
    {
      onFailure: () => [],
      onInitial: () => [],
      onSuccess: ({ value }) =>
        value.map((tag) => ({ label: tag.name, value: tag.name })),
    },
  );

  return h.div
    .class(
      "mx-auto flex min-h-[calc(100vh-4rem)] w-full flex-col items-center px-4 pt-16 md:pt-24",
    )
    .children(
      h.h1
        .class(
          "mb-6 text-center text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-100 md:text-5xl",
        )
        .children("Find the moment you remember."),
      h.form
        .attr("aria-label", "Search posts")
        .attr("role", "search")
        .class("flex w-full max-w-xl items-end gap-2")
        .on("submit", HomeMessage.SubmittedSearch())
        .children(
          Input(h, {
            props: { value: model.queryDraft },
            onUpdate: ({ value }) =>
              HomeMessage.UpdatedSearchQuery({ query: value }),
          })
            .attr("id", "search-input")
            .attr("aria-label", "Search posts")
            .attr("type", "search")
            .attr("placeholder", "One piece...")
            .attr("maxlength", String(MAX_SEARCH_QUERY_LENGTH))
            .class(
              "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100",
            ),
          Button(h, {
            props: { type: "button" },
            onPress: HomeMessage.SubmittedSearch(),
          })
            .class(
              "cursor-pointer rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-gray-700 active:scale-[0.98] dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200",
            )
            .children("Search"),
        ),
      h.div
        .class("mt-3 w-full max-w-xl")
        .children(saveSearchActions(h, h.queries.session)),
      tagFilterView(h, model, allTagItems),
      h.section
        .class("mt-4 w-full max-w-md")
        .children(
          h.h2
            .class(
              "mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300",
            )
            .children("Popular Tags"),
          popularTagsView(h, h.queries.popularTags),
        ),
      saveSearchDialog(h, model),
      savedSearchesDialog(h, model, h.queries.savedSearches),
    );
});

export const HomePage = HomeDef.make({
  init: ($) => ({
    queryDraft: $.props.route.search.q ?? "",
    route: $.props.route,
    saveDialogOpen: false,
    saveError: null,
    saveName: "",
    savePending: false,
    savedDialogOpen: false,
    savedSearchError: null,
    searchPending: false,
    searchRevision: 0,
    selectedTags: [],
    tagInput: "",
    tagPickerOpen: false,
  }),
  update: {
    ChangedRoute: ($, { route }) =>
      $.evolve({ queryDraft: route.search.q ?? "", route }),
    ClickedDeleteSavedSearch: ($, { id }) =>
      $.run(DeleteSavedSearch.make({ id })),
    ClickedSavedSearch: ($, savedSearch) =>
      $.evolve({ savedDialogOpen: false }).emit(
        HomeEvents.RequestedSavedSearch({
          dateRange: savedSearch.dateRange,
          q: savedSearch.q,
          sortBy: savedSearch.sortBy,
          tags: savedSearch.tags,
        }),
      ),
    ClickedTag: ($, { name }) => $.emit(HomeEvents.RequestedTag({ name })),
    ClosedSaveSearch: ($) =>
      $.evolve({ saveDialogOpen: false, savePending: false }),
    ClosedSavedSearches: ($) => $.evolve({ savedDialogOpen: false }),
    ElapsedSearchDebounce: ($, { query, revision }) => {
      if (
        !$.model.searchPending ||
        revision !== $.model.searchRevision ||
        query !== $.model.queryDraft
      ) {
        return $.model;
      }

      return $.evolve({ searchPending: false }).emit(
        HomeEvents.RequestedSearch({ query, replace: true }),
      );
    },
    FailedDeleteSavedSearch: ($, { reason }) =>
      $.evolve({ savedSearchError: reason }),
    FailedSaveSearch: ($, { reason }) =>
      $.evolve({ saveError: reason, savePending: false }),
    OpenedTagPicker: ($) => $.evolve({ tagPickerOpen: true }),
    OpenedSaveSearch: ($) =>
      $.evolve({ saveDialogOpen: true, saveError: null, saveName: "" }),
    OpenedSavedSearches: ($) =>
      $.evolve({ savedDialogOpen: true, savedSearchError: null }),
    PickedTagFilter: ($, { tags }) =>
      $.evolve({
        selectedTags: tags,
        tagInput: "",
        tagPickerOpen: false,
      }).emit(HomeEvents.RequestedTagFilter({ q: $.model.queryDraft, tags })),
    RequestedCloseTagPicker: ($) =>
      $.evolve({ tagInput: "", tagPickerOpen: false }),
    RequestedInputValueTagFilter: ($, { text }) => $.evolve({ tagInput: text }),
    RequestedOpenTagPicker: ($) => $.evolve({ tagPickerOpen: true }),
    SubmittedSaveSearch: ($) => {
      const name = $.model.saveName.trim();

      if (name === "") return $.model;

      return $.evolve({ saveError: null, savePending: true }).run(
        SaveSearch.make({
          dateRange: "all",
          name,
          q: $.model.queryDraft,
          sortBy: "newest",
          tags: [],
        }),
      );
    },
    SubmittedSearch: ($) =>
      $.evolve({
        searchPending: false,
        searchRevision: $.model.searchRevision + 1,
      }).emit(
        HomeEvents.RequestedSearch({
          query: $.model.queryDraft,
          replace: false,
        }),
      ),
    SucceededDeleteSavedSearch: ($) => $.evolve({ savedSearchError: null }),
    SucceededSaveSearch: ($) =>
      $.evolve({
        saveDialogOpen: false,
        saveName: "",
        savePending: false,
      }),
    UpdatedSavedSearchName: ($, { name }) => $.evolve({ saveName: name }),
    UpdatedSearchQuery: ($, { query }) => {
      const searchRevision = $.model.searchRevision + 1;
      const shouldDebounce = query.length > 2 || query.length === 0;

      return $.evolve({
        queryDraft: query,
        searchPending: shouldDebounce,
        searchRevision,
      });
    },
  },
  subscriptions: ({ model }) => [
    Router.subscription(HomeRoute, model.route, (route) =>
      HomeMessage.ChangedRoute({ route }),
    ),
    model.searchPending &&
      Subscription.make(
        "search-debounce",
        [model.searchRevision, model.queryDraft],
        ([revision, query]) =>
          Stream.fromEffect(
            Effect.as(
              Effect.sleep(Duration.millis(500)),
              HomeMessage.ElapsedSearchDebounce({ query, revision }),
            ),
          ),
      ),
  ],
  view: homeView,
});
