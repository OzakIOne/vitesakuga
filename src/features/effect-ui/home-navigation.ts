import type {
  HomeSavedSearchRequest,
  HomeSearchRequest,
} from "src/features/effect-ui/home-messages";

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

export const navigationForSavedSearch = (search: HomeSavedSearchRequest) => ({
  to: "/posts" as const,
  search: {
    dateRange: search.dateRange,
    q: search.q,
    sortBy: search.sortBy,
    tags: [...search.tags],
  },
});
