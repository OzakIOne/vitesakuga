import { Schema, SchemaGetter } from "effect";
import { ServerFn } from "sigil/fn";

import { PostId } from "../ids";
import { sanitize } from "../sanitize";
import { AppServerError } from "./error";

const MAX_COMMENT_LENGTH = 2000;

const commentContent = Schema.String.pipe(
  Schema.decode({
    decode: SchemaGetter.transform((val) => sanitize(val)),
    encode: SchemaGetter.transform((val) => val),
  }),
  Schema.check(
    Schema.isMaxLength(MAX_COMMENT_LENGTH, {
      message: `Comments must not exceed ${MAX_COMMENT_LENGTH} characters`,
    }),
  ),
);

export const CommentMentionSchema = Schema.Struct({
  userId: Schema.String,
  username: Schema.String,
});

export const CommentWithUserSchema = Schema.Struct({
  content: Schema.String,
  createdAt: Schema.String,
  id: Schema.Number,
  mentions: Schema.Array(CommentMentionSchema),
  postId: Schema.Number,
  userId: Schema.String,
  userImage: Schema.NullOr(Schema.String),
  userName: Schema.String,
});

export const CommentsListSchema = Schema.Array(CommentWithUserSchema);

export const AddedCommentSchema = Schema.Struct({
  content: Schema.String,
  createdAt: Schema.Union([Schema.String, Schema.DateFromString]),
  id: Schema.Number,
  postId: Schema.Number,
  userId: Schema.String,
});

export const CommentMutationResultSchema = Schema.Struct({
  success: Schema.Boolean,
});

export const fetchComments = ServerFn.make("fetchComments", {
  error: AppServerError,
  payload: {
    postId: Schema.Number,
  },
  success: CommentsListSchema,
});

export const addComment = ServerFn.make("addComment", {
  error: AppServerError,
  payload: {
    content: commentContent,
    postId: PostId,
  },
  success: AddedCommentSchema,
});

export const deleteComment = ServerFn.make("deleteComment", {
  error: AppServerError,
  payload: {
    commentId: Schema.Number,
  },
  success: CommentMutationResultSchema,
});

export const updateComment = ServerFn.make("updateComment", {
  error: AppServerError,
  payload: {
    commentId: Schema.Number,
    content: commentContent,
  },
  success: CommentMutationResultSchema,
});
