import { Query } from "@effect/ui";
import { Schema } from "effect";
import { MAX_SEARCH_QUERY_LENGTH } from "src/lib/search/search-limits";

const popularTagSchema = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  postCount: Schema.Number,
});

export type PopularTag = typeof popularTagSchema.Type;

export class PopularTagsUnavailable extends Schema.TaggedError<PopularTagsUnavailable>()(
  "PopularTagsUnavailable",
  {
    reason: Schema.String,
  },
) {}

export class PopularTags extends Query.Service<PopularTags>()(
  "home/PopularTags",
  {
    error: PopularTagsUnavailable,
    staleTime: "30 seconds",
    success: Schema.Array(popularTagSchema),
  },
) {}

const sessionSchema = Schema.Struct({
  actorId: Schema.NullOr(Schema.String),
  hasMutationActor: Schema.Boolean,
});

export type HomeSession = typeof sessionSchema.Type;

export class Session extends Query.Service<Session>()("home/Session", {
  staleTime: "Infinity",
  success: sessionSchema,
}) {}

const savedSearchSchema = Schema.Struct({
  created_at: Schema.String,
  date_range: Schema.Literals(["all", "today", "week", "month"]),
  id: Schema.Number,
  name: Schema.String,
  q: Schema.String,
  sort_by: Schema.Literals(["newest", "oldest"]),
  tags: Schema.Array(Schema.String),
});

export type SavedSearch = typeof savedSearchSchema.Type;

export const SavedSearchesTag = Query.Tag("home/SavedSearches");

export class SavedSearches extends Query.Service<SavedSearches>()(
  "home/SavedSearches",
  {
    staleTime: "30 seconds",
    success: Schema.Array(savedSearchSchema),
    tags: [SavedSearchesTag],
  },
) {}

export const saveSearchInputSchema = Schema.Struct({
  dateRange: Schema.Literals(["all", "today", "week", "month"]),
  name: Schema.String.pipe(Schema.check(Schema.isMaxLength(100))),
  q: Schema.String.pipe(
    Schema.check(Schema.isMaxLength(MAX_SEARCH_QUERY_LENGTH)),
  ),
  sortBy: Schema.Literals(["newest", "oldest"]),
  tags: Schema.Array(Schema.String),
});

export type SaveSearchInput = typeof saveSearchInputSchema.Type;

export const deleteSavedSearchInputSchema = Schema.Struct({
  id: Schema.Number,
});

const tagOptionSchema = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
});

export class AllTags extends Query.Service<AllTags>()("home/AllTags", {
  staleTime: "5 minutes",
  success: Schema.Array(tagOptionSchema),
}) {}
