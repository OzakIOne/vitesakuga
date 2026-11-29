import { Effect } from "effect";
import { getAllPopularTags } from "src/lib/tags/tags.service";

import { PopularTags, PopularTagsUnavailable } from "./home-data";

export const PopularTagsLayer = PopularTags.toLayer(() =>
  Effect.tryPromise({
    catch: (error) => new PopularTagsUnavailable({ reason: String(error) }),
    try: () => getAllPopularTags(),
  }),
);
