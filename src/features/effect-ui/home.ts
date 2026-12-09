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
import { css } from "src/styles/css";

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

const secondaryButtonClass = css.class({
  cursor: "pointer",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  paddingInline: 3,
  paddingBlock: 1.5,
  fontSize: "sm",
  fontWeight: "medium",
  color: "$tone-700",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-50",
  },
  _active: {
    transform: "scale(0.98)",
  },
  _dark: {
    borderColor: "$tone-700",
    color: "$tone-200",
    _hover: {
      backgroundColor: "$tone-800",
    },
  },
});

const statusBoxClass = css.class({
  borderRadius: "md",
  backgroundColor: "$tone-50",
  padding: 4,
  _dark: {
    backgroundColor: "$tone-900",
  },
});

const statusTitleClass = css.class({
  fontWeight: "semibold",
  color: "$tone-900",
  _dark: {
    color: "$tone-100",
  },
});

const statusDescriptionClass = css.class({
  marginTop: 1,
  fontSize: "sm",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

const mutedTextClass = css.class({
  fontSize: "sm",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

const popularTagsListClass = css.class({
  display: "flex",
  listStyleType: "none",
  flexWrap: "wrap",
  gap: 2,
  padding: 0,
});

const popularTagPillClass = css.class({
  cursor: "pointer",
  borderRadius: "full",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  paddingInline: 3,
  paddingBlock: 1,
  fontSize: "sm",
  color: "$tone-700",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-50",
  },
  _active: {
    transform: "scale(0.98)",
  },
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-900",
    color: "$tone-200",
    _hover: {
      backgroundColor: "$tone-800",
    },
  },
});

const savedSearchErrorClass = css.class({
  marginBottom: 2,
  fontSize: "sm",
  color: "$danger-600",
});

const savedSearchesListClass = css.class({
  display: "flex",
  listStyleType: "none",
  flexDirection: "column",
  gap: 2,
  padding: 0,
});

const savedSearchRowClass = css.class({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
});

const deleteButtonClass = css.class({
  cursor: "pointer",
  borderRadius: "md",
  paddingInline: 2,
  paddingBlock: 1,
  fontSize: "sm",
  color: "$danger-600",
  _hover: {
    backgroundColor: "$danger-50",
  },
});

const actionsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 2,
});

const dialogStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
  padding: 4,
});

const dialogHeadingClass = css.class({
  fontSize: "lg",
  fontWeight: "semibold",
});

const dialogInputClass = css.class({
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  paddingInline: 3,
  paddingBlock: 2,
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-950",
  },
});

const errorTextClass = css.class({
  fontSize: "sm",
  color: "$danger-600",
});

const dialogFooterClass = css.class({
  display: "flex",
  justifyContent: "flex-end",
  gap: 2,
});

const dialogSubmitButtonClass = css.class({
  cursor: "pointer",
  borderRadius: "md",
  backgroundColor: "$tone-900",
  paddingInline: 3,
  paddingBlock: 1.5,
  fontSize: "sm",
  fontWeight: "semibold",
  color: "$white",
  _disabled: {
    opacity: 0.5,
  },
  _dark: {
    backgroundColor: "$white",
    color: "$tone-900",
  },
});

const dialogCloseRowClass = css.class({
  display: "flex",
  justifyContent: "flex-end",
});

const tagFilterSectionClass = css.class({
  marginTop: 4,
  width: "full",
  maxWidth: "xl",
});

const sectionHeadingClass = css.class({
  marginBottom: 3,
  fontSize: "sm",
  fontWeight: "semibold",
  color: "$tone-700",
  _dark: {
    color: "$tone-300",
  },
});

const comboboxRootClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const comboboxChipsClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 1,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  padding: 1,
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-950",
  },
});

const comboboxChipClass = css.class({
  display: "inline-flex",
  alignItems: "center",
  gap: 1,
  borderRadius: "sm",
  backgroundColor: "$tone-100",
  paddingInline: 2,
  paddingBlock: 0.5,
  fontSize: "sm",
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const comboboxChipRemoveClass = css.class({
  cursor: "pointer",
  color: "$tone-500",
});

const comboboxInputClass = css.class({
  minWidth: "10rem",
  flex: "1 1 0%",
  backgroundColor: "transparent",
  paddingInline: 1,
  paddingBlock: 0.5,
  fontSize: "sm",
  outlineStyle: "none",
});

const comboboxPopupClass = css.class({
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  padding: 1,
  boxShadow: "sm",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-900",
  },
});

const comboboxEmptyClass = css.class({
  paddingInline: 2,
  paddingBlock: 1,
  fontSize: "sm",
  color: "$tone-500",
});

const comboboxItemClass = css.class({
  cursor: "pointer",
  borderRadius: "sm",
  paddingInline: 2,
  paddingBlock: 1,
  textAlign: "left",
  fontSize: "sm",
  _hover: {
    backgroundColor: "$tone-100",
  },
  _dark: {
    _hover: {
      backgroundColor: "$tone-800",
    },
  },
});

const homeContainerClass = css.class({
  marginInline: "auto",
  display: "flex",
  minHeight: "calc(100vh - 4rem)",
  width: "full",
  flexDirection: "column",
  alignItems: "center",
  paddingInline: 4,
  paddingTop: 16,
  md: {
    paddingTop: 24,
  },
});

const homeHeadingClass = css.class({
  marginBottom: 6,
  textAlign: "center",
  fontSize: "4xl",
  fontWeight: "bold",
  letterSpacing: "tight",
  color: "$tone-900",
  _dark: {
    color: "$tone-100",
  },
  md: {
    fontSize: "5xl",
  },
});

const searchFormClass = css.class({
  display: "flex",
  width: "full",
  maxWidth: "xl",
  alignItems: "flex-end",
  gap: 2,
});

const searchInputClass = css.class({
  width: "full",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  paddingInline: 3,
  paddingBlock: 2,
  fontSize: "base",
  color: "$tone-900",
  _placeholder: {
    color: "$tone-500",
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineOffset: "2px",
    outlineColor: "$accent-600",
  },
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-950",
    color: "$tone-100",
  },
});

const searchSubmitButtonClass = css.class({
  cursor: "pointer",
  borderRadius: "md",
  backgroundColor: "$tone-900",
  paddingInline: 4,
  paddingBlock: 2,
  fontSize: "sm",
  fontWeight: "semibold",
  color: "$white",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-700",
  },
  _active: {
    transform: "scale(0.98)",
  },
  _dark: {
    backgroundColor: "$white",
    color: "$tone-900",
    _hover: {
      backgroundColor: "$tone-200",
    },
  },
});

const saveActionsContainerClass = css.class({
  marginTop: 3,
  width: "full",
  maxWidth: "xl",
});

const popularTagsSectionClass = css.class({
  marginTop: 4,
  width: "full",
  maxWidth: "md",
});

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
        .class(statusBoxClass)
        .children(
          h.p.class(statusTitleClass).children("Tags are unavailable"),
          h.p.class(statusDescriptionClass).children("Try reloading the page."),
        ),
    onInitial: () =>
      h.div
        .class(statusBoxClass)
        .children(h.p.class(mutedTextClass).children("Loading tags…")),
    onSuccess: ({ value: popularTags }) =>
      popularTags.length === 0
        ? h.div
            .class(statusBoxClass)
            .children(
              h.p.class(statusTitleClass).children("No tags found"),
              h.p
                .class(statusDescriptionClass)
                .children("Tags will appear as posts are added."),
            )
        : h.ul.class(popularTagsListClass).children(
            popularTags.map((tag) =>
              h.li.key(String(tag.id)).children(
                h.a
                  .attr("href", `/posts/tags/${encodeURIComponent(tag.name)}`)
                  .on("click", HomeMessage.ClickedTag({ name: tag.name }), {
                    preventDefault: true,
                  })
                  .class(popularTagPillClass)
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
      h.p.attr("role", "alert").class(savedSearchErrorClass).children(error),
    AsyncResult.match(result, {
      onFailure: () =>
        h.p.class(mutedTextClass).children("Saved searches are unavailable."),
      onInitial: () =>
        h.p.class(mutedTextClass).children("Loading saved searches…"),
      onSuccess: ({ value: savedSearches }) =>
        savedSearches.length === 0
          ? h.p.class(mutedTextClass).children("No saved searches yet.")
          : h.ul.class(savedSearchesListClass).children(
              savedSearches.map((savedSearch) =>
                h.li
                  .key(String(savedSearch.id))
                  .class(savedSearchRowClass)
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
                      .class(deleteButtonClass)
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
        : h.div.class(actionsRowClass).children(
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
        .class(dialogStackClass)
        .on("submit", HomeMessage.SubmittedSaveSearch())
        .children(
          h.h2.class(dialogHeadingClass).children("Save this search"),
          Input(h, {
            props: { value: model.saveName },
            onUpdate: ({ value }) =>
              HomeMessage.UpdatedSavedSearchName({ name: value }),
          })
            .attr("aria-label", "Saved search name")
            .attr("placeholder", "My favorite action scenes")
            .class(dialogInputClass),
          model.saveError !== null &&
            h.p
              .attr("role", "alert")
              .class(errorTextClass)
              .children(model.saveError),
          h.div.class(dialogFooterClass).children(
            Button(h, {
              props: { type: "button" },
              onPress: HomeMessage.ClosedSaveSearch(),
            })
              .class(secondaryButtonClass)
              .children("Cancel"),
            Button(h, { props: { type: "submit" } })
              .class(dialogSubmitButtonClass)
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
      h.div.class(dialogStackClass).children(
        h.h2.class(dialogHeadingClass).children("Saved searches"),
        savedSearchesList(h, result, model.savedSearchError),
        h.div.class(dialogCloseRowClass).children(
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

  return h.section.class(tagFilterSectionClass).children(
    h.h2.class(sectionHeadingClass).children("Filter by Tags"),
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
        h.div.class(comboboxRootClass).children(
          combobox.chips(h.div.class(comboboxChipsClass)).children(
            ...combobox.selectedItems.map(({ label, value }) =>
              combobox
                .chip({
                  element: h.div.class(comboboxChipClass),
                  value,
                })
                .children(
                  label,
                  combobox
                    .chipRemove({
                      element: h.button
                        .attr("type", "button")
                        .attr("aria-label", `Remove ${label}`)
                        .class(comboboxChipRemoveClass),
                      value,
                    })
                    .children("×"),
                ),
            ),
            combobox.input(
              h.input
                .attr("aria-label", "Filter by tags")
                .attr("placeholder", "Select tags to filter…")
                .class(comboboxInputClass),
            ),
          ),
          model.tagPickerOpen &&
            combobox.popup(h.div.class(comboboxPopupClass)).children(
              combobox
                .empty(h.div.class(comboboxEmptyClass))
                .children("No tags found"),
              combobox.list(h.div).children(
                ...combobox.items.map(({ label, value }) =>
                  combobox
                    .item({
                      element: h.div.class(comboboxItemClass),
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

  return h.div.class(homeContainerClass).children(
    h.h1.class(homeHeadingClass).children("Find the moment you remember."),
    h.form
      .attr("aria-label", "Search posts")
      .attr("role", "search")
      .class(searchFormClass)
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
          .class(searchInputClass),
        Button(h, {
          props: { type: "button" },
          onPress: HomeMessage.SubmittedSearch(),
        })
          .class(searchSubmitButtonClass)
          .children("Search"),
      ),
    h.div
      .class(saveActionsContainerClass)
      .children(saveSearchActions(h, h.queries.session)),
    tagFilterView(h, model, allTagItems),
    h.section
      .class(popularTagsSectionClass)
      .children(
        h.h2.class(sectionHeadingClass).children("Popular Tags"),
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
