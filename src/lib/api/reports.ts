import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { PostId } from "../ids";
import { submitPostReportSchema } from "../reports/reports.schema";
import { AppServerError } from "./error";

export const PostReportResultSchema = Schema.Struct({
  postId: PostId,
  reported: Schema.Literal(true),
});

export const submitPostReport = ServerFn.make("submitPostReport", {
  error: AppServerError,
  payload: submitPostReportSchema.fields,
  success: PostReportResultSchema,
});
