import { queryOptions } from "@tanstack/react-query";

import { tagsKeys } from "./tags.queries";
import {
  getAllPopularTags,
  getAllTags,
  getTagFollowState,
  setTagFollowed,
} from "./tags.service";

export const allTagsQuery = () =>
  queryOptions({
    gcTime: 10 * 60 * 1000,
    queryFn: () => getAllTags(),
    queryKey: tagsKeys.collection(),
    select: (tags) =>
      tags.toSorted((left, right) => left.name.localeCompare(right.name)),
    staleTime: 5 * 60 * 1000,
  });

export const tagsQueryGetPopularTags = () =>
  queryOptions({
    gcTime: 5 * 60 * 1000, // 5 minutes
    queryFn: () => getAllPopularTags(),
    queryKey: tagsKeys.popular(),
    staleTime: 30 * 1000, // 30 seconds
  });

export const tagFollowStateQuery = (tagName: string, enabled: boolean) =>
  queryOptions({
    enabled,
    queryFn: () => getTagFollowState({ data: { tagName } }),
    queryKey: tagsKeys.followState(tagName),
    staleTime: 5 * 60 * 1000,
  });

export const updateTagFollowed = (data: {
  readonly followed: boolean;
  readonly tagName: string;
}) => setTagFollowed({ data });
