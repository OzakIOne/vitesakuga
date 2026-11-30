import { UiSchema } from "@effect/ui";
import { Schema } from "effect";
import { HomeRoute } from "src/features/effect-ui/routes";
import { MAX_SEARCH_QUERY_LENGTH } from "src/lib/search/search-limits";

const searchQuerySchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(MAX_SEARCH_QUERY_LENGTH)),
);

const savedSearchNameSchema = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(100)),
);

const dateRangeSchema = Schema.Literals(["all", "today", "week", "month"]);
const sortBySchema = Schema.Literals(["newest", "oldest"]);

export const HomeMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: HomeRoute },
  ClickedDeleteSavedSearch: { id: Schema.Number },
  ClickedSavedSearch: {
    dateRange: dateRangeSchema,
    name: Schema.String,
    q: searchQuerySchema,
    savedSearchId: Schema.Number,
    sortBy: sortBySchema,
    tags: Schema.Array(Schema.String),
  },
  ClickedTag: { name: searchQuerySchema },
  ClosedSaveSearch: {},
  ClosedSavedSearches: {},
  ElapsedSearchDebounce: {
    query: searchQuerySchema,
    revision: Schema.Number,
  },
  FailedDeleteSavedSearch: { reason: Schema.String },
  FailedSaveSearch: { reason: Schema.String },
  OpenedSaveSearch: {},
  OpenedSavedSearches: {},
  OpenedTagPicker: {},
  PickedTagFilter: { tags: Schema.Array(Schema.String) },
  RequestedCloseTagPicker: {},
  RequestedInputValueTagFilter: { text: Schema.String },
  RequestedOpenTagPicker: {},
  SubmittedSaveSearch: {},
  SubmittedSearch: {},
  SucceededDeleteSavedSearch: { id: Schema.Number },
  SucceededSaveSearch: { name: Schema.String },
  UpdatedSavedSearchName: { name: savedSearchNameSchema },
  UpdatedSearchQuery: { query: searchQuerySchema },
});

export const HomeEvents = UiSchema.TaggedEnum({
  RequestedSavedSearch: {
    dateRange: dateRangeSchema,
    q: searchQuerySchema,
    sortBy: sortBySchema,
    tags: Schema.Array(Schema.String),
  },
  RequestedSearch: {
    query: searchQuerySchema,
    replace: Schema.Boolean,
  },
  RequestedTagFilter: {
    q: searchQuerySchema,
    tags: Schema.Array(Schema.String),
  },
  RequestedTag: { name: searchQuerySchema },
});

export type HomeSavedSearchRequest = {
  readonly dateRange: "all" | "today" | "week" | "month";
  readonly q: string;
  readonly sortBy: "newest" | "oldest";
  readonly tags: ReadonlyArray<string>;
};

export type HomeSearchRequest = {
  readonly query: string;
  readonly replace: boolean;
};
