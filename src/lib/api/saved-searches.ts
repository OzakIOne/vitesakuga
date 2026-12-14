import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import {
  deleteSavedSearchInputSchema,
  savedSearchDateRangeSchema,
  savedSearchSortBySchema,
  saveSearchInputSchema,
} from "../saved-searches/saved-searches.schema";
import { AppServerError } from "./error";

export const SavedSearchSchema = Schema.Struct({
  created_at: Schema.String,
  date_range: savedSearchDateRangeSchema,
  id: Schema.Number,
  name: Schema.String,
  q: Schema.String,
  sort_by: savedSearchSortBySchema,
  tags: Schema.Array(Schema.String),
});

export const SavedSearchListSchema = Schema.Array(SavedSearchSchema);

export const DeleteSavedSearchResultSchema = Schema.Struct({
  success: Schema.Boolean,
});

export const saveSearch = ServerFn.make("saveSearch", {
  error: AppServerError,
  payload: saveSearchInputSchema.fields,
  success: SavedSearchSchema,
});

export const fetchSavedSearches = ServerFn.make("fetchSavedSearches", {
  error: AppServerError,
  payload: {},
  success: SavedSearchListSchema,
});

export const deleteSavedSearch = ServerFn.make("deleteSavedSearch", {
  error: AppServerError,
  payload: deleteSavedSearchInputSchema.fields,
  success: DeleteSavedSearchResultSchema,
});
