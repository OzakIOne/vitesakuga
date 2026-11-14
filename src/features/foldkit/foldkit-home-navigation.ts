import type { HomeNavigationIntent } from "src/features/foldkit/foldkit-home-program";

export const navigationForHomeIntent = (intent: HomeNavigationIntent) => ({
  to: "/posts" as const,
  replace: intent.replace,
  search: {
    dateRange: "all" as const,
    q: intent.query,
    sortBy: "newest" as const,
    tags: [],
  },
});
