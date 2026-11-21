import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import type { OnChangeFn, RowSelectionState } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

import {
  useBulkAddPostsToPlaylist,
  useBulkRemovePostsFromPlaylist,
  useReorderPlaylistPosts,
  useUpdatePlaylist,
} from "./playlists.hooks";
import { playlistsQueryDetailInfinite } from "./playlists.query-options";
import type { PlaylistDetailResult } from "./playlists.service";

export type PlaylistPostTableRow = {
  readonly addedAt: string;
  readonly createdAt: string | null;
  readonly description: string | null;
  readonly id: number | null;
  readonly isOrphan: boolean;
  readonly position: number;
  readonly postId: number;
  readonly thumbnailKey: string | null;
  readonly title: string | null;
  readonly userId: string | null;
  readonly userName: string | null;
};

export type PlaylistPostsTableHandle = {
  readonly canReorder: boolean;
  readonly fetchNextPage: () => void;
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
  readonly onReorder: (postIds: number[]) => void;
  readonly onRowSelectionChange: OnChangeFn<RowSelectionState>;
  readonly rowSelection: RowSelectionState;
  readonly rows: readonly PlaylistPostTableRow[];
};

export const parsePlaylistPostIds = (raw: string): number[] => [
  ...new Set(
    raw
      .split(/[\s,]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0),
  ),
];

export const projectPlaylistRows = (
  pages: ReadonlyArray<{ readonly data: PlaylistDetailResult["data"] }>,
): PlaylistPostTableRow[] =>
  pages.flatMap((page) =>
    page.data.map((item): PlaylistPostTableRow => {
      if ("orphan" in item) {
        return {
          addedAt: item.added_at,
          createdAt: null,
          description: null,
          id: null,
          isOrphan: true,
          position: item.position,
          postId: item.post_id,
          thumbnailKey: null,
          title: null,
          userId: null,
          userName: null,
        };
      }
      return {
        addedAt: item.added_at,
        createdAt: item.created_at,
        description: item.description,
        id: item.id,
        isOrphan: false,
        position: item.position,
        postId: item.post_id,
        thumbnailKey: item.thumbnail_key,
        title: item.title,
        userId: item.user_id,
        userName: item.user_name,
      };
    }),
  );

export const selectedPostIdsFromSelection = (
  selection: RowSelectionState,
): number[] =>
  Object.entries(selection)
    .filter(([, selected]) => Boolean(selected))
    .map(([key]) => Number(key))
    .filter((id) => Number.isInteger(id) && id > 0);

export const usePlaylistManager = ({
  playlistId,
  userId,
}: {
  readonly playlistId: number;
  readonly userId: string;
}) => {
  const updatePlaylist = useUpdatePlaylist(userId);
  const reorderPosts = useReorderPlaylistPosts(userId);
  const addPostsMutation = useBulkAddPostsToPlaylist({ playlistId, userId });
  const removePostsMutation = useBulkRemovePostsFromPlaylist({
    playlistId,
    userId,
  });

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [postIdsInput, setPostIdsInputState] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSuspenseInfiniteQuery(playlistsQueryDetailInfinite({ playlistId }));

  const playlist = data.pages[0]?.playlist;
  const rows = useMemo(() => projectPlaylistRows(data.pages), [data.pages]);
  const canReorder = !hasNextPage;

  const selectedPostIds = useMemo(
    () => selectedPostIdsFromSelection(rowSelection),
    [rowSelection],
  );

  const setPostIdsInput = useCallback((value: string) => {
    setPostIdsInputState(value);
    setAddError(null);
  }, []);

  const addPosts = useCallback(() => {
    const ids = parsePlaylistPostIds(postIdsInput);
    if (ids.length === 0) {
      setAddError("Enter at least one valid post ID");
      return;
    }
    setAddError(null);
    addPostsMutation.mutate(ids, {
      onSuccess: () => {
        setPostIdsInputState("");
        setAddError(null);
      },
    });
  }, [addPostsMutation, postIdsInput]);

  const clearSelection = useCallback(() => {
    setRowSelection({});
  }, []);

  const removeSelected = useCallback(() => {
    if (selectedPostIds.length === 0) {
      return;
    }
    removePostsMutation.mutate(selectedPostIds, {
      onSuccess: () => {
        setRowSelection({});
      },
    });
  }, [removePostsMutation, selectedPostIds]);

  const toggleVisibility = useCallback(() => {
    if (!playlist) {
      return;
    }
    updatePlaylist.mutate({
      isPublic: !playlist.is_public,
      playlistId: playlist.id,
    });
  }, [playlist, updatePlaylist]);

  const onReorder = useCallback(
    (postIds: number[]) => {
      if (!canReorder) {
        return;
      }
      reorderPosts.mutate({ playlistId, postIds });
    },
    [canReorder, playlistId, reorderPosts],
  );

  const table: PlaylistPostsTableHandle = useMemo(
    () => ({
      canReorder,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage,
      onReorder,
      onRowSelectionChange: setRowSelection,
      rowSelection,
      rows,
    }),
    [
      canReorder,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage,
      onReorder,
      rowSelection,
      rows,
    ],
  );

  return {
    addError,
    addPosts,
    addResult: addPostsMutation.data,
    canReorder,
    clearSelection,
    hasNextPage,
    isAddingPosts: addPostsMutation.isPending,
    isRemovingPosts: removePostsMutation.isPending,
    isTogglingVisibility:
      updatePlaylist.isPending &&
      updatePlaylist.variables?.playlistId === playlist?.id,
    playlist,
    postIdsInput,
    removeSelected,
    rows,
    selectedCount: selectedPostIds.length,
    setPostIdsInput,
    table,
    toggleVisibility,
  };
};
