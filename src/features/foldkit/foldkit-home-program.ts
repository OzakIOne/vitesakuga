import { Duration, Effect, Schema, Stream } from "effect";
import {
  Command,
  Message,
  Port,
  Runtime,
  Struct,
  Subscription,
  Update,
} from "foldkit";
import type { Html, HtmlBuilder } from "foldkit/html";
import {
  MAX_SEARCH_QUERY_LENGTH,
  MAX_TAG_NAME_LENGTH,
} from "src/lib/search/search-limits";

const searchQuerySchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(MAX_SEARCH_QUERY_LENGTH)),
);

const tagNameSchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(MAX_TAG_NAME_LENGTH)),
);

const popularTagSchema = Schema.Struct({
  id: Schema.Number,
  name: tagNameSchema,
  postCount: Schema.Number,
});

export type PopularTag = typeof popularTagSchema.Type;

const homeNavigationIntentSchema = Schema.Union([
  Schema.Struct({
    _tag: Schema.Literal("Search"),
    query: searchQuerySchema,
    replace: Schema.Boolean,
  }),
  Schema.Struct({
    _tag: Schema.Literal("PopularTag"),
    tagName: tagNameSchema,
  }),
]);

export type HomeNavigationIntent = typeof homeNavigationIntentSchema.Type;

const searchStatusSchema = Schema.Union([
  Schema.Struct({
    _tag: Schema.Literal("Idle"),
    revision: Schema.Number,
  }),
  Schema.Struct({
    _tag: Schema.Literal("Debouncing"),
    revision: Schema.Number,
  }),
]);

const homeModelSchema = Schema.Struct({
  popularTags: Schema.Array(popularTagSchema),
  queryDraft: searchQuerySchema,
  searchStatus: searchStatusSchema,
});

type HomeModel = typeof homeModelSchema.Type;

const homeFlagsSchema = Schema.Struct({
  popularTags: Schema.Array(popularTagSchema),
});

type HomeFlags = typeof homeFlagsSchema.Type;

const HomeMessage = Message.defineMessageUnion({
  QueryChanged: { query: searchQuerySchema },
  SearchSubmitted: {},
  DebouncedSearchElapsed: {
    query: searchQuerySchema,
    revision: Schema.Number,
  },
  PopularTagSelected: { tagName: tagNameSchema },
  PopularTagsChanged: { popularTags: Schema.Array(popularTagSchema) },
  NavigationSent: {},
});

type HomeMessage = typeof HomeMessage.Type;

export const homePorts = {
  inbound: {
    popularTagsChanged: Port.inbound(Schema.Array(popularTagSchema)),
  },
  outbound: {
    navigationRequested: Port.outbound(homeNavigationIntentSchema),
  },
};

const emitNavigation = Command.define("FoldkitHome.EmitNavigation", {
  args: { intent: homeNavigationIntentSchema },
  messages: [HomeMessage.NavigationSent],
  execute: ({ intent }) =>
    Port.emit(homePorts.outbound.navigationRequested, intent).pipe(
      Effect.withSpan("FoldkitHome.NavigationRequested"),
      Effect.as(HomeMessage.NavigationSent()),
    ),
});

const subscriptions = Subscription.make<HomeModel, HomeMessage>()((entry) => ({
  popularTagsChanged: Port.subscriptionEntry(
    homePorts.inbound.popularTagsChanged,
    (popularTags) => HomeMessage.PopularTagsChanged({ popularTags }),
  ),
  queryDebounce: entry(
    {
      query: searchQuerySchema,
      searchStatus: searchStatusSchema,
    },
    {
      modelToDependencies: (model) => ({
        query: model.queryDraft,
        searchStatus: model.searchStatus,
      }),
      dependenciesToStream: ({ query, searchStatus }) => {
        if (searchStatus._tag === "Idle") {
          return Stream.empty;
        }

        return Stream.fromEffect(
          Effect.sleep(Duration.millis(500)).pipe(
            Effect.as(
              HomeMessage.DebouncedSearchElapsed({
                query,
                revision: searchStatus.revision,
              }),
            ),
          ),
        );
      },
    },
  ),
}));

const init: Runtime.ElementInit<HomeModel, HomeMessage, HomeFlags> = (
  flags,
) => ({
  model: {
    popularTags: flags.popularTags,
    queryDraft: "",
    searchStatus: { _tag: "Idle", revision: 0 },
  },
});

export const update = (
  model: HomeModel,
  message: HomeMessage,
): Update.Return<HomeModel, HomeMessage> =>
  HomeMessage.match<Update.Return<HomeModel, HomeMessage>>(message, {
    QueryChanged: ({ query }) => {
      const revision = model.searchStatus.revision + 1;
      const shouldDebounce = query.length > 2 || query.length === 0;
      const searchStatus: HomeModel["searchStatus"] = shouldDebounce
        ? { _tag: "Debouncing", revision }
        : { _tag: "Idle", revision };

      return {
        model: Struct.modifyFields(model, {
          queryDraft: () => query,
          searchStatus: () => searchStatus,
        }),
      };
    },
    SearchSubmitted: () => {
      const revision = model.searchStatus.revision + 1;

      return {
        model: Struct.modifyFields(model, {
          searchStatus: () => ({ _tag: "Idle", revision }),
        }),
        commands: [
          emitNavigation({
            intent: { _tag: "Search", query: model.queryDraft, replace: false },
          }),
        ],
      };
    },
    DebouncedSearchElapsed: ({ query, revision }) => {
      if (
        model.searchStatus._tag !== "Debouncing" ||
        revision !== model.searchStatus.revision ||
        query !== model.queryDraft
      ) {
        return { model };
      }

      return {
        model: Struct.modifyFields(model, {
          searchStatus: () => ({ _tag: "Idle", revision }),
        }),
        commands: [
          emitNavigation({
            intent: { _tag: "Search", query, replace: true },
          }),
        ],
      };
    },
    PopularTagSelected: ({ tagName }) => ({
      model: Struct.modifyFields(model, {
        searchStatus: () => ({
          _tag: "Idle",
          revision: model.searchStatus.revision + 1,
        }),
      }),
      commands: [
        emitNavigation({
          intent: { _tag: "PopularTag", tagName },
        }),
      ],
    }),
    PopularTagsChanged: ({ popularTags }) => ({
      model: Struct.modifyFields(model, {
        popularTags: () => popularTags,
      }),
    }),
    NavigationSent: () => ({ model }),
  });

export const view = (model: HomeModel, h: HtmlBuilder<HomeMessage>): Html => {
  const popularTags =
    model.popularTags.length === 0
      ? h.div(
          [h.Class("rounded-md bg-gray-50 p-4 dark:bg-gray-900")],
          [
            h.p(
              [h.Class("font-semibold text-gray-900 dark:text-gray-100")],
              ["No tags found"],
            ),
            h.p(
              [h.Class("mt-1 text-sm text-gray-600 dark:text-gray-400")],
              ["Tags will appear as posts are added."],
            ),
          ],
        )
      : h.ul(
          [h.Class("flex list-none flex-wrap gap-2 p-0")],
          model.popularTags.map((tag) =>
            h.li(
              [h.Key(String(tag.id))],
              [
                h.button(
                  [
                    h.Class(
                      "cursor-pointer rounded-full border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors duration-150 hover:bg-gray-50 active:scale-[0.98] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800",
                    ),
                    h.OnClick(
                      HomeMessage.PopularTagSelected({ tagName: tag.name }),
                    ),
                    h.Type("button"),
                  ],
                  [`${tag.name} (${tag.postCount})`],
                ),
              ],
            ),
          ),
        );

  return h.div(
    [
      h.Class(
        "mx-auto flex min-h-[calc(100vh-4rem)] w-full flex-col items-center px-4 pt-16 md:pt-24",
      ),
    ],
    [
      h.h1(
        [
          h.Class(
            "mb-6 text-center text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-100 md:text-5xl",
          ),
        ],
        ["Find the moment you remember."],
      ),
      h.form(
        [
          h.AriaLabel("Search posts"),
          h.Class("flex w-full max-w-xl items-end gap-2"),
          h.OnSubmit(HomeMessage.SearchSubmitted()),
          h.Role("search"),
        ],
        [
          h.label(
            [h.Class("sr-only")],
            [
              "Search posts",
              h.input([
                h.Class(
                  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100",
                ),
                h.Maxlength(MAX_SEARCH_QUERY_LENGTH),
                h.OnInput((query) => HomeMessage.QueryChanged({ query })),
                h.Placeholder("One piece..."),
                h.Type("search"),
                h.Value(model.queryDraft),
              ]),
            ],
          ),
          h.button(
            [
              h.Class(
                "cursor-pointer rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-gray-700 active:scale-[0.98] dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200",
              ),
              h.Type("submit"),
            ],
            ["Search"],
          ),
        ],
      ),
      h.section(
        [h.Class("mt-4 w-full max-w-md")],
        [
          h.h2(
            [
              h.Class(
                "mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300",
              ),
            ],
            ["Popular Tags"],
          ),
          popularTags,
        ],
      ),
    ],
  );
};

export const createFoldkitHomeProgram = (input: {
  readonly container: HTMLElement;
  readonly popularTags: ReadonlyArray<PopularTag>;
}) =>
  Runtime.makeElement({
    Model: homeModelSchema,
    Flags: homeFlagsSchema,
    container: input.container,
    flags: Effect.succeed({ popularTags: input.popularTags }),
    init,
    ports: homePorts,
    subscriptions,
    update,
    view,
  });
