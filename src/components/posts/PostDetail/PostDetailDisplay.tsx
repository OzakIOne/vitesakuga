import { useReducer, useState } from "react";
import { Comments } from "src/components/comments/Comments";
import { PlaylistAddModal } from "src/components/playlists/PlaylistAddModal";
import { Post } from "src/components/posts/Post";
import {
  PostSeriesMetadataFields,
  toSeriesDraft,
  toSeriesPayload,
  type SeriesDraft,
} from "src/components/posts/PostDetail/post-series-metadata-fields";
import { PostEditHistory } from "src/components/posts/PostDetail/PostEditHistory";
import { PostEditSuggestionDialog } from "src/components/posts/PostDetail/PostEditSuggestionDialog";
import {
  MoreFromSeriesPanel,
  SeriesNavigationPanel,
} from "src/components/posts/SeriesHub";
import { ReportDialog } from "src/components/reports/ReportDialog";
import { Button } from "src/components/ui/button";
import { Field, Input, Textarea } from "src/components/ui/field";
import { Box, HStack, VStack } from "src/components/ui/layout";
import { TagInput } from "src/components/ui/tag-input";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import { useUpdatePost } from "src/lib/posts/posts.hooks";
import type { Tag } from "src/lib/posts/posts.schema";
import type { fetchPostDetail } from "src/lib/posts/posts.service";
import type { fetchSeriesHub } from "src/lib/posts/posts.service";
import type { SeriesNavigation } from "src/lib/posts/series-hubs";
import { css } from "src/styles/css";

const editFormClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const titleInputClass = css.class({
  height: "auto",
  paddingInline: 2,
  paddingBlock: 1,
  fontSize: "2xl",
  fontWeight: "bold",
});

type PostDetailDisplayProps = {
  post: Awaited<ReturnType<typeof fetchPostDetail>>["post"];
  user: Awaited<ReturnType<typeof fetchPostDetail>>["user"];
  initialTags: Awaited<ReturnType<typeof fetchPostDetail>>["tags"];
  relatedPost: Awaited<ReturnType<typeof fetchPostDetail>>["relatedPost"];
  seriesNavigation: SeriesNavigation | null;
  seriesPosts: Awaited<ReturnType<typeof fetchSeriesHub>>["posts"] | undefined;
  images?: string[] | undefined;
};

type EditState = {
  isEditing: boolean;
  titleDraft: string;
  descriptionDraft: string;
  seriesDraft: SeriesDraft;
  sourceDraft: string;
  tagsDraft: Tag[];
};

type EditAction =
  | {
      type: "startEditing";
      title: string;
      description: string;
      series: SeriesDraft;
      source: string;
      tags: Tag[];
    }
  | { type: "updateSeries"; field: keyof SeriesDraft; value: string }
  | { type: "updateTitle"; title: string }
  | { type: "updateDescription"; description: string }
  | { type: "updateSource"; source: string }
  | { type: "updateTags"; tags: Tag[] }
  | { type: "stopEditing" };

function editReducer(state: EditState, action: EditAction): EditState {
  switch (action.type) {
    case "startEditing":
      return {
        isEditing: true,
        titleDraft: action.title,
        descriptionDraft: action.description,
        seriesDraft: action.series,
        sourceDraft: action.source,
        tagsDraft: action.tags,
      };
    case "updateSeries":
      return {
        ...state,
        seriesDraft: { ...state.seriesDraft, [action.field]: action.value },
      };
    case "updateTitle":
      return { ...state, titleDraft: action.title };
    case "updateDescription":
      return { ...state, descriptionDraft: action.description };
    case "updateSource":
      return { ...state, sourceDraft: action.source };
    case "updateTags":
      return { ...state, tagsDraft: action.tags };
    case "stopEditing":
      return { ...state, isEditing: false };
    default:
      return state;
  }
}

export function PostDetailDisplay({
  post,
  user,
  initialTags,
  relatedPost,
  seriesNavigation,
  seriesPosts,
  images,
}: PostDetailDisplayProps) {
  const { actorId, can, canOnOwned, hasMutationActor } = useCapabilities();
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [showSuggestionDialog, setShowSuggestionDialog] = useState(false);
  const [editState, dispatchEdit] = useReducer(editReducer, {
    isEditing: false,
    titleDraft: post.title ?? "",
    descriptionDraft: post.description ?? "",
    seriesDraft: toSeriesDraft(post),
    sourceDraft: post.source ?? "",
    tagsDraft: initialTags,
  });
  const {
    isEditing,
    titleDraft,
    descriptionDraft,
    seriesDraft,
    sourceDraft,
    tagsDraft,
  } = editState;

  const isOwner = actorId === user.id;
  const canEditPost = canOnOwned({
    ownerId: user.id,
    own: "posts:edit-own",
    any: "posts:edit-any",
  });
  const canSuggestEdit =
    actorId !== null && !isOwner && can("posts:suggest-edit");

  const updatePostMutation = useUpdatePost(post);

  const startEditing = () => {
    dispatchEdit({
      type: "startEditing",
      title: post.title ?? "",
      description: post.description ?? "",
      series: toSeriesDraft(post),
      source: post.source ?? "",
      tags: initialTags,
    });
  };

  const save = () => {
    const trimmedTitle = titleDraft.trim();
    if (!trimmedTitle || descriptionDraft.trim().length < 3) {
      return;
    }
    updatePostMutation.mutate(
      {
        ...toSeriesPayload(seriesDraft),
        description: descriptionDraft,
        operationKey: `post-update:${post.id}:${post.version}:${crypto.randomUUID()}`,
        source: sourceDraft.trim() || undefined,
        tags: tagsDraft,
        title: trimmedTitle,
      },
      { onSuccess: () => dispatchEdit({ type: "stopEditing" }) },
    );
  };

  return (
    <VStack align="stretch" gap={4}>
      <Box border="1px" borderRadius="md" p={4} shadow="md">
        {isEditing && canEditPost ? (
          <div className={editFormClass}>
            <Input
              aria-label="Post title"
              autoFocus
              className={titleInputClass}
              disabled={updatePostMutation.isPending}
              onChange={(e) => {
                dispatchEdit({ type: "updateTitle", title: e.target.value });
              }}
              value={titleDraft}
            />
            <Field.Root>
              <Field.Label htmlFor="post-description">Description</Field.Label>
              <Textarea
                disabled={updatePostMutation.isPending}
                id="post-description"
                onChange={(e) => {
                  dispatchEdit({
                    type: "updateDescription",
                    description: e.target.value,
                  });
                }}
                value={descriptionDraft}
              />
            </Field.Root>
            <Field.Root>
              <Field.Label htmlFor="post-source">Source URL</Field.Label>
              <Input
                disabled={updatePostMutation.isPending}
                id="post-source"
                onChange={(e) => {
                  dispatchEdit({
                    type: "updateSource",
                    source: e.target.value,
                  });
                }}
                placeholder="Link to the original source (Twitter, YouTube, etc.)"
                value={sourceDraft}
              />
            </Field.Root>
            <PostSeriesMetadataFields
              disabled={updatePostMutation.isPending}
              draft={seriesDraft}
              onChange={(field, value) => {
                dispatchEdit({ type: "updateSeries", field, value });
              }}
            />
            <Field.Root>
              <Field.Label>Tags</Field.Label>
              <TagInput
                onChange={(tags) => dispatchEdit({ type: "updateTags", tags })}
                value={tagsDraft}
              />
            </Field.Root>
            <HStack gap={2}>
              <Button
                disabled={
                  !titleDraft.trim() ||
                  descriptionDraft.trim().length < 3 ||
                  updatePostMutation.isPending
                }
                loading={updatePostMutation.isPending}
                onClick={save}
              >
                Save
              </Button>
              <Button
                disabled={updatePostMutation.isPending}
                onClick={() => {
                  dispatchEdit({ type: "stopEditing" });
                }}
                variant="ghost"
              >
                Cancel
              </Button>
            </HStack>
          </div>
        ) : (
          <Post
            images={images}
            onAddToPlaylist={
              can("playlists:edit-own")
                ? () => setShowPlaylistModal(true)
                : undefined
            }
            onEditClick={canEditPost ? startEditing : undefined}
            onReportClick={
              hasMutationActor && actorId !== user.id
                ? () => {
                    setShowReportDialog(true);
                  }
                : undefined
            }
            onSuggestEditClick={
              canSuggestEdit ? () => setShowSuggestionDialog(true) : undefined
            }
            post={post}
            relatedPost={relatedPost}
            tags={initialTags}
            user={user}
          />
        )}
      </Box>

      <PostEditHistory postOwnerId={user.id} postId={post.id} />

      {showPlaylistModal && actorId !== null && can("playlists:edit-own") && (
        <PlaylistAddModal
          onCancel={() => {
            setShowPlaylistModal(false);
          }}
          postId={post.id}
          userId={actorId}
        />
      )}

      {showReportDialog &&
        hasMutationActor &&
        actorId !== user.id &&
        actorId !== null && (
          <ReportDialog
            onCancel={() => {
              setShowReportDialog(false);
            }}
            postId={post.id}
          />
        )}

      <SeriesNavigationPanel navigation={seriesNavigation} />
      <MoreFromSeriesPanel
        currentPostId={post.id}
        posts={seriesPosts}
        title={post.animeTitle}
      />

      {showSuggestionDialog && canSuggestEdit && (
        <PostEditSuggestionDialog
          onCancel={() => setShowSuggestionDialog(false)}
          post={post}
        />
      )}

      <Comments postId={post.id} />
    </VStack>
  );
}
