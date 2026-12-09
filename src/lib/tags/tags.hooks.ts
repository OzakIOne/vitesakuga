import { createListCollection } from "@ark-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useMutationWithFeedback } from "src/lib/mutations/mutation-feedback";
import { postsKeys } from "src/lib/posts/posts.queries";
import type { Tag } from "src/lib/posts/posts.schema";

import { tagsKeys } from "./tags.queries";
import {
  allTagsQuery,
  tagFollowStateQuery,
  updateTagFollowed,
} from "./tags.query-options";

const EMPTY_TAGS: Tag[] = [];

export function useTagCollection(options: {
  search: string;
  exclude?: readonly string[];
}) {
  const { search, exclude = [] } = options;

  const { data: allTags = EMPTY_TAGS } = useQuery(allTagsQuery());

  const excludeSet = useMemo(() => new Set(exclude), [exclude]);
  const normalizedSearch = search.toLowerCase();
  const filteredTags = useMemo(
    () =>
      allTags.filter(
        (tag) =>
          !excludeSet.has(tag.name) &&
          tag.name.toLowerCase().includes(normalizedSearch),
      ),
    [allTags, excludeSet, normalizedSearch],
  );
  const collection = useMemo(
    () => createListCollection({ items: filteredTags.map((tag) => tag.name) }),
    [filteredTags],
  );

  return { allTags, filteredTags, collection };
}

export function useTagFollowState(tagName: string, enabled: boolean) {
  return useQuery(tagFollowStateQuery(tagName, enabled));
}

export function useSetTagFollowed(tagName: string) {
  const queryClient = useQueryClient();

  return useMutationWithFeedback({
    errorFallback: "Could not update followed tags",
    errorTitle: "Followed tags could not be updated",
    mutationFn: async (followed: boolean) =>
      updateTagFollowed({ followed, tagName }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: tagsKeys.followState(tagName),
      });
      await queryClient.invalidateQueries({
        queryKey: postsKeys.searchInfiniteAll(),
      });
    },
    successDescription: "Your followed-tag feed will use this preference.",
    successTitle: "Followed tags updated",
  });
}
