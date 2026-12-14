import { Schema } from "effect";

export class AppServerError extends Schema.TaggedError<AppServerError>()(
  "AppServerError",
  {
    message: Schema.String,
    tag: Schema.String,
  },
) {}
