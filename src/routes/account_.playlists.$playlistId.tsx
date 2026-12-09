import { Portal } from "@ark-ui/react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { EmptyState } from "src/components/EmptyState";
import { PlaylistPostsTable } from "src/components/playlists/PlaylistPostsTable";
import { Button, CloseButton } from "src/components/ui/button";
import { Badge } from "src/components/ui/feedback";
import { Field, Input } from "src/components/ui/field";
import { Box, HStack, VStack } from "src/components/ui/layout";
import { Dialog } from "src/components/ui/overlay";
import { Heading, Text } from "src/components/ui/typography";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import { playlistsQueryDetailInfinite } from "src/lib/playlists/playlists.query-options";
import { usePlaylistManager } from "src/lib/playlists/use-playlist-manager";
import { rethrowRouteDataError } from "src/lib/router/not-found";
import { parsePositiveIntegerRouteParam } from "src/lib/router/route-params";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const playlistViewportClass = css.class({
  height: "calc(100dvh - 4rem)",
});

const minHeightZeroClass = css.class({
  minHeight: 0,
});

export const Route = createFileRoute("/account_/playlists/$playlistId")({
  component: ManagePlaylistContent,
  ssr: "data-only",
  notFoundComponent: () => <NotFoundContent />,
  beforeLoad: ({ context, location }) => {
    if (!context.user) {
      throw redirect({
        search: { redirect: location.pathname },
        to: "/login",
      });
    }
    return { user: context.user };
  },
  loader: async ({ context, params }) => {
    const playlistId = parsePositiveIntegerRouteParam(params.playlistId);
    try {
      await context.queryClient.infiniteQuery({
        ...playlistsQueryDetailInfinite({ playlistId }),
        staleTime: "static",
      });
    } catch (error) {
      rethrowRouteDataError(error);
    }
  },
  head: () => ({
    meta: seo({
      description: "Manage a ViteSakuga playlist.",
      noIndex: true,
      title: "Manage playlist · ViteSakuga",
    }),
  }),
});

function NotFoundContent() {
  return (
    <Box p={4}>
      <Text>Playlist not found</Text>
      <Link to="/account/playlists">
        <Text color="blue.500">Back to my playlists</Text>
      </Link>
    </Box>
  );
}

function ManagePlaylistContent() {
  const { user } = Route.useRouteContext();
  const { canOnOwned } = useCapabilities();
  const params = Route.useParams();
  const playlistId = parsePositiveIntegerRouteParam(params.playlistId);

  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const manager = usePlaylistManager({ playlistId, userId: user.id });
  const { playlist, rows, selectedCount } = manager;

  if (!playlist || playlist.user_id !== user.id) {
    return (
      <Box p={4}>
        <Text>You can only manage your own playlists.</Text>
        <Link to="/account/playlists">
          <Text color="blue.500">Back to my playlists</Text>
        </Link>
      </Box>
    );
  }

  if (
    !canOnOwned({
      ownerId: playlist.user_id,
      own: "playlists:edit-own",
    })
  ) {
    return (
      <Box p={4}>
        <Text>Playlist editing is unavailable for this account.</Text>
      </Box>
    );
  }

  return (
    <Box
      display="flex"
      direction="column"
      overflow="hidden"
      p={4}
      className={playlistViewportClass}
    >
      <VStack align="start" gap={2} mb={6}>
        <Heading as="h1" size="2xl">
          {playlist.title}
        </Heading>
        {playlist.description && (
          <Text color="gray.500">{playlist.description}</Text>
        )}
        <HStack gap={4}>
          <Text color="gray.500" fontSize="sm">
            {playlist.post_count} post
            {playlist.post_count !== 1 ? "s" : ""}
          </Text>
          <Badge
            borderRadius="full"
            colorPalette={playlist.is_public ? "green" : "gray"}
            px={2}
            size="sm"
          >
            {playlist.is_public ? "Public" : "Private"}
          </Badge>
          <Button
            aria-pressed={playlist.is_public}
            colorPalette={playlist.is_public ? "gray" : "green"}
            loading={manager.isTogglingVisibility}
            onClick={manager.toggleVisibility}
            size="xs"
            variant={playlist.is_public ? "outline" : "solid"}
          >
            {playlist.is_public ? "Make private" : "Make public"}
          </Button>
          <Link to="/account/playlists">
            <Text color="blue.500" fontSize="sm">
              Back to playlists
            </Text>
          </Link>
        </HStack>
      </VStack>

      <Box
        border="1px solid"
        borderColor="gray.200"
        borderRadius="md"
        mb={4}
        p={4}
      >
        <Field.Root invalid={manager.addError !== null}>
          <Field.Label>Add posts by ID</Field.Label>
          <HStack align="start" gap={2}>
            <Input
              onChange={(e) => manager.setPostIdsInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) {
                  return;
                }
                if (e.key === "Enter") manager.addPosts();
              }}
              placeholder="e.g. 12, 45, 67"
              value={manager.postIdsInput}
            />
            <Button
              disabled={!manager.postIdsInput.trim()}
              loading={manager.isAddingPosts}
              onClick={manager.addPosts}
              size="sm"
            >
              Add posts
            </Button>
          </HStack>
          <Field.HelperText>
            Comma or space separated post IDs. Posts already in the playlist are
            skipped.
          </Field.HelperText>
          {manager.addError && (
            <Field.ErrorText>{manager.addError}</Field.ErrorText>
          )}
          {manager.addResult && (
            <Text color="green.600" fontSize="xs">
              Added {manager.addResult.added}, skipped{" "}
              {manager.addResult.already_added} already in playlist,{" "}
              {manager.addResult.not_found} not found.
            </Text>
          )}
        </Field.Root>
      </Box>

      <HStack gap={2} mb={4}>
        <Dialog.Root
          onOpenChange={(details) => {
            if (!details.open) {
              setRemoveConfirmOpen(false);
            }
          }}
          open={removeConfirmOpen}
          role="alertdialog"
        >
          <Dialog.Trigger asChild>
            <Button
              colorPalette="red"
              disabled={selectedCount === 0}
              onClick={() => setRemoveConfirmOpen(true)}
              size="xs"
              variant="outline"
            >
              Remove selected ({selectedCount})
            </Button>
          </Dialog.Trigger>
          <Portal>
            <Dialog.Backdrop />
            <Dialog.Positioner>
              <Dialog.Content>
                <Dialog.Header>
                  <Dialog.Title>Remove posts from playlist?</Dialog.Title>
                </Dialog.Header>
                <Dialog.Body>
                  <Dialog.Description>
                    {selectedCount} {selectedCount === 1 ? "post" : "posts"}{" "}
                    will be removed from this playlist. You can add them back by
                    their post ID.
                  </Dialog.Description>
                </Dialog.Body>
                <Dialog.Footer>
                  <Dialog.ActionTrigger asChild>
                    <Button variant="outline">Cancel</Button>
                  </Dialog.ActionTrigger>
                  <Button
                    colorPalette="red"
                    loading={manager.isRemovingPosts}
                    onClick={() => {
                      manager.removeSelected();
                      setRemoveConfirmOpen(false);
                    }}
                  >
                    Remove {selectedCount}{" "}
                    {selectedCount === 1 ? "post" : "posts"}
                  </Button>
                </Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <CloseButton size="sm" />
                </Dialog.CloseTrigger>
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>
        {selectedCount > 0 && (
          <Button onClick={manager.clearSelection} size="xs" variant="ghost">
            Clear selection
          </Button>
        )}
      </HStack>

      <Box
        className={minHeightZeroClass}
        display="flex"
        direction="column"
        flex={1}
      >
        {rows.length === 0 ? (
          <Box className={minHeightZeroClass} display="flex" flex={1}>
            <EmptyState
              description="Add posts by ID to start building this playlist."
              title="This playlist is empty"
            />
          </Box>
        ) : (
          <Box
            className={minHeightZeroClass}
            display="flex"
            direction="column"
            flex={1}
          >
            {!manager.canReorder && (
              <Text color="gray.500" fontSize="xs" mb={2}>
                Scroll to the end of the playlist to enable drag &amp; drop
                reordering.
              </Text>
            )}
            <PlaylistPostsTable manager={manager.table} />
          </Box>
        )}
      </Box>
    </Box>
  );
}
