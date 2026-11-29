import { Query } from "@effect/ui";
import { Schema } from "effect";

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
