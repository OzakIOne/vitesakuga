import { Router, Subscription, UiSchema } from "@effect/ui";
import { Button, Input } from "@effect/ui-kit";
import { Html } from "@effect/ui/html";
import { Duration, Effect, Schema, Stream } from "effect";
import { AsyncResult } from "effect/reactivity";
import {
  type PopularTag,
  PopularTags,
  type PopularTagsUnavailable,
} from "src/features/effect-ui/home-data";
import { HomeRoute } from "src/features/effect-ui/routes";
import { MAX_SEARCH_QUERY_LENGTH } from "src/lib/search/search-limits";

const searchQuerySchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(MAX_SEARCH_QUERY_LENGTH)),
);

export const HomeMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: HomeRoute },
  UpdatedSearchQuery: { query: searchQuerySchema },
  ClickedTag: { name: searchQuerySchema },
  SubmittedSearch: {},
  ElapsedSearchDebounce: {
    query: searchQuerySchema,
    revision: Schema.Number,
  },
});

type HomeMessageType = typeof HomeMessage.Type;

export const HomeEvents = UiSchema.TaggedEnum({
  RequestedSearch: {
    query: searchQuerySchema,
    replace: Schema.Boolean,
  },
  RequestedTag: { name: searchQuerySchema },
});

export type HomeSearchRequest = {
  readonly query: string;
  readonly replace: boolean;
};

const HomeDef = Html.component({
  name: "HomePage",
  props: Schema.Struct({ route: HomeRoute }),
  model: Schema.Struct({
    queryDraft: searchQuerySchema,
    route: HomeRoute,
    searchPending: Schema.Boolean,
    searchRevision: Schema.Number,
  }),
  message: HomeMessage,
  events: HomeEvents,
  queries: {
    popularTags: { args: () => ({}), query: PopularTags },
  },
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

const homeView = HomeDef.view((h, model) =>
  h.div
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
    ),
);

export const HomePage = HomeDef.make({
  init: ($) => ({
    queryDraft: "",
    route: $.props.route,
    searchPending: false,
    searchRevision: 0,
  }),
  update: {
    ChangedRoute: ($, { route }) => $.evolve({ route }),
    UpdatedSearchQuery: ($, { query }) => {
      const searchRevision = $.model.searchRevision + 1;
      const shouldDebounce = query.length > 2 || query.length === 0;

      return $.evolve({
        queryDraft: query,
        searchPending: shouldDebounce,
        searchRevision,
      });
    },
    ClickedTag: ($, { name }) => $.emit(HomeEvents.RequestedTag({ name })),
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
