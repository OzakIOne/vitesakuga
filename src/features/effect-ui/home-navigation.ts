import type { HomeSearchRequest } from "src/features/effect-ui/home";

export const navigationForHomeSearch = (search: HomeSearchRequest) => ({
  to: "/posts" as const,
  replace: search.replace,
  search: {
    dateRange: "all" as const,
    q: search.query,
    sortBy: "newest" as const,
    tags: [],
  },
});
