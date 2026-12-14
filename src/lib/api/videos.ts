import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { AppServerError } from "./error";

export const VideoRevisionSchema = Schema.Struct({
  createdAt: Schema.String,
  id: Schema.Number,
  postId: Schema.Number,
  replacedBy: Schema.String,
  videoKey: Schema.String,
});

export const GcPreviewResultSchema = Schema.Struct({
  orphanKeys: Schema.Array(Schema.String),
  purgeableRevisions: Schema.Array(VideoRevisionSchema),
});

export const GcRunResultSchema = Schema.Struct({
  deletedKeys: Schema.Number,
  purgedRevisions: Schema.Number,
});

export const previewGc = ServerFn.make("previewGc", {
  error: AppServerError,
  payload: {},
  success: GcPreviewResultSchema,
});

export const runGc = ServerFn.make("runGc", {
  error: AppServerError,
  payload: {},
  success: GcRunResultSchema,
});
