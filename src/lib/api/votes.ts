import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { postVoteSchema } from "../db/schema/sakuga.utils";
import {
  fetchLikedPostsSchema,
  removePostVoteSchema,
  setPostVoteSchema,
} from "../votes/votes.schema";
import { AppServerError } from "./error";
import { PaginationMetaSchema } from "./posts";

export const PostVotesSummarySchema = Schema.Struct({
  dislikes: Schema.Number,
  likes: Schema.Number,
  userVote: Schema.NullOr(postVoteSchema),
});

export const LikedPostRowSchema = Schema.Struct({
  added_at: Schema.String,
  created_at: Schema.String,
  description: Schema.String,
  id: Schema.Number,
  position: Schema.Number,
  post_id: Schema.Number,
  thumbnail_key: Schema.String,
  title: Schema.String,
  user_id: Schema.NullOr(Schema.String),
  user_name: Schema.NullOr(Schema.String),
  video_key: Schema.NullOr(Schema.String),
});

export const LikedPlaylistMetaSchema = Schema.Struct({
  description: Schema.NullOr(Schema.String),
  is_public: Schema.Boolean,
  post_count: Schema.Number,
  thumbnail_key: Schema.NullOr(Schema.String),
  title: Schema.String,
});

export const LikedPostsResultSchema = Schema.Struct({
  data: Schema.Array(LikedPostRowSchema),
  meta: Schema.Struct({
    pagination: PaginationMetaSchema,
  }),
  playlist: LikedPlaylistMetaSchema,
});

export const fetchPostVotes = ServerFn.make("fetchPostVotes", {
  error: AppServerError,
  payload: {
    postId: Schema.Number,
  },
  success: PostVotesSummarySchema,
});

export const setPostVote = ServerFn.make("setPostVote", {
  error: AppServerError,
  payload: setPostVoteSchema.fields,
  success: PostVotesSummarySchema,
});

export const removePostVote = ServerFn.make("removePostVote", {
  error: AppServerError,
  payload: removePostVoteSchema.fields,
  success: PostVotesSummarySchema,
});

export const fetchLikedPosts = ServerFn.make("fetchLikedPosts", {
  error: AppServerError,
  payload: fetchLikedPostsSchema.fields,
  success: LikedPostsResultSchema,
});
