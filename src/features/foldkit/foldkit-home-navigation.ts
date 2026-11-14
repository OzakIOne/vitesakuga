import type { HomeNavigationIntent } from "src/features/foldkit/foldkit-home-program";

type HomeNavigationOptions =
  | {
      readonly to: "/posts";
      readonly replace: boolean;
      readonly search: {
        readonly dateRange: "all";
        readonly q: string;
        readonly sortBy: "newest";
        readonly tags: ReadonlyArray<string>;
      };
    }
  | {
      readonly to: "/posts/tags/$tag";
      readonly params: { readonly tag: string };
    };

export const navigationForHomeIntent = (
  intent: HomeNavigationIntent,
): HomeNavigationOptions => {
  switch (intent._tag) {
    case "Search":
      return {
        to: "/posts",
        replace: intent.replace,
        search: {
          dateRange: "all",
          q: intent.query,
          sortBy: "newest",
          tags: [],
        },
      };
    case "PopularTag":
      return {
        to: "/posts/tags/$tag",
        params: { tag: intent.tagName },
      };
    default: {
      const exhaustive: never = intent;
      return exhaustive;
    }
  }
};
