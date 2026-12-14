import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import {
  setTagFollowedSchema,
  tagFollowStateSchema,
} from "../tags/tags.schema";
import { AppServerError } from "./error";

export const TagItemSchema = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
});

export const TagListSchema = Schema.Array(TagItemSchema);

export const PopularTagSchema = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  postCount: Schema.Number,
});

export const PopularTagListSchema = Schema.Array(PopularTagSchema);

export const TagFollowStateSchema = Schema.Struct({
  followed: Schema.Boolean,
  tagName: Schema.String,
});

export const getAllTags = ServerFn.make("getAllTags", {
  error: AppServerError,
  payload: {},
  success: TagListSchema,
});

export const getAllPopularTags = ServerFn.make("getAllPopularTags", {
  error: AppServerError,
  payload: {},
  success: PopularTagListSchema,
});

export const getTagFollowState = ServerFn.make("getTagFollowState", {
  error: AppServerError,
  payload: tagFollowStateSchema.fields,
  success: TagFollowStateSchema,
});

export const setTagFollowed = ServerFn.make("setTagFollowed", {
  error: AppServerError,
  payload: setTagFollowedSchema.fields,
  success: TagFollowStateSchema,
});
