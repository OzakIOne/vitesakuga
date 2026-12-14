import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import {
  editIdSchema,
  fetchPostEditsSchema,
  postEditPayloadSchema,
  postEditPreviousPayloadSchema,
  proposeEditSchema,
} from "../post-edits/post-edits.schema";
import { AppServerError } from "./error";

export const PostEditStatusSchema = Schema.Literals([
  "approved",
  "pending",
  "rejected",
]);

export const PostEditHistoryEntrySchema = Schema.Struct({
  approvals: Schema.Array(Schema.String),
  createdAt: Schema.String,
  id: Schema.Number,
  payload: postEditPayloadSchema,
  postId: Schema.Number,
  previousPayload: postEditPreviousPayloadSchema,
  resolvedAt: Schema.NullOr(Schema.String),
  resolvedBy: Schema.NullOr(Schema.String),
  resolvedByName: Schema.NullOr(Schema.String),
  status: PostEditStatusSchema,
  suggestedBy: Schema.String,
  suggestedByName: Schema.String,
});

export const PostEditsResultSchema = Schema.Array(PostEditHistoryEntrySchema);

export const ProposeEditResultSchema = Schema.Struct({
  editId: Schema.Number,
});

export const ApproveEditResultSchema = Schema.Struct({
  applied: Schema.Boolean,
});

export const RejectEditResultSchema = Schema.Struct({
  rejected: Schema.Boolean,
});

export const proposeEdit = ServerFn.make("proposeEdit", {
  error: AppServerError,
  payload: proposeEditSchema.fields,
  success: ProposeEditResultSchema,
});

export const approveEdit = ServerFn.make("approveEdit", {
  error: AppServerError,
  payload: editIdSchema.fields,
  success: ApproveEditResultSchema,
});

export const rejectEdit = ServerFn.make("rejectEdit", {
  error: AppServerError,
  payload: editIdSchema.fields,
  success: RejectEditResultSchema,
});

export const fetchPostEdits = ServerFn.make("fetchPostEdits", {
  error: AppServerError,
  payload: fetchPostEditsSchema.fields,
  success: PostEditsResultSchema,
});
