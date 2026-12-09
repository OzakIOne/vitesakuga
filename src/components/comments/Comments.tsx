import { ClientOnly, Portal } from "@ark-ui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import { LuPencil, LuTrash2 } from "react-icons/lu";
import { EmptyState } from "src/components/EmptyState";
import { CommentContent } from "src/components/mentions/CommentContent";
import { MentionTextarea } from "src/components/mentions/MentionTextarea";
import { Button, CloseButton, IconButton } from "src/components/ui/button";
import { Spinner } from "src/components/ui/feedback";
import { Textarea } from "src/components/ui/field";
import { Box, HStack, Stack } from "src/components/ui/layout";
import { Avatar, Card } from "src/components/ui/media";
import { Dialog } from "src/components/ui/overlay";
import { Heading, Text } from "src/components/ui/typography";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import {
  useAddComment,
  useDeleteComment,
  useUpdateComment,
} from "src/lib/comments/comments.hooks";
import { commentsQueryOptions } from "src/lib/comments/comments.query-options";
import type { fetchComments } from "src/lib/comments/comments.service";
import { useCommentDraft } from "src/lib/comments/useCommentDraft";
import { deTokenizeForEditing } from "src/lib/mentions/mentions";
import { useCommentsFns } from "src/lib/server-fns.context";
import { css } from "src/styles/css";
import { formatDateUtc } from "src/utils/date-format";

const authorLinkClass = css.class({
  display: "flex",
  alignItems: "center",
  gap: 2,
  _hover: { textDecoration: "underline" },
});

type CommentsProps = {
  postId: number;
};

type CommentRow = Awaited<ReturnType<typeof fetchComments>>[number];

function CommentsContent({ postId }: CommentsProps) {
  const { actorId, canOnOwned, hasMutationActor } = useCapabilities();
  const [commentIdToDelete, setCommentIdToDelete] = useState<number | null>(
    null,
  );

  const { fetchComments: fetchCommentsFn } = useCommentsFns();
  const { data: comments } = useSuspenseQuery(
    commentsQueryOptions(postId, fetchCommentsFn),
  );

  const deleteCommentMutation = useDeleteComment(postId);
  let selectedComment: CommentRow | undefined;
  for (const comment of comments) {
    if (comment.id !== commentIdToDelete) continue;
    selectedComment = comment;
    break;
  }
  const canDeleteSelected =
    selectedComment !== undefined &&
    canOnOwned({
      ownerId: selectedComment.userId,
      own: "comments:delete-own",
      any: "comments:delete-any",
    });

  const handleDeleteComment = () => {
    if (commentIdToDelete !== null && canDeleteSelected) {
      deleteCommentMutation.mutate(
        { commentId: commentIdToDelete },
        { onSuccess: () => setCommentIdToDelete(null) },
      );
    }
  };

  return (
    <Box borderRadius="md" padding="4">
      <Heading as="h2" mb={4} size="lg">
        Comments
      </Heading>

      {hasMutationActor && actorId !== null && (
        <ClientOnly fallback={null}>
          <CommentComposer currentUserId={actorId} postId={postId} />
        </ClientOnly>
      )}
      {actorId === null && (
        <Box mb={4}>
          <Text color="gray.600" fontStyle="italic">
            You need to be logged in to write a comment.
          </Text>
        </Box>
      )}

      <Box>
        {comments.length === 0 ? (
          <EmptyState
            description="Start the conversation on this post."
            title="No comments yet"
            titleAs="h3"
          />
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onDelete={() => {
                setCommentIdToDelete(comment.id);
              }}
            />
          ))
        )}
      </Box>

      <Dialog.Root
        onOpenChange={() => {
          setCommentIdToDelete(null);
        }}
        open={commentIdToDelete !== null && canDeleteSelected}
        role="alertdialog"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Delete Comment?</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>
                  Are you sure you want to delete this comment? This action
                  cannot be undone.
                </Dialog.Description>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline">Cancel</Button>
                </Dialog.ActionTrigger>
                <Button
                  colorPalette="red"
                  loading={deleteCommentMutation.isPending}
                  onClick={handleDeleteComment}
                >
                  Delete Comment
                </Button>
              </Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Box>
  );
}

function CommentItem({
  comment,
  onDelete,
}: {
  comment: CommentRow;
  onDelete: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  // Stored mention tokens are hydrated to their current handle so the editor
  // only ever shows plain `@handle` text; the server re-canonicalizes on save.
  const [editContent, setEditContent] = useState(() =>
    deTokenizeForEditing(
      comment.content,
      new Map(comment.mentions.map((m) => [m.userId, m.username])),
    ),
  );

  const updateCommentMutation = useUpdateComment(comment.postId);
  const { canOnOwned } = useCapabilities();
  const canEdit = canOnOwned({
    ownerId: comment.userId,
    own: "comments:edit-own",
    any: "comments:edit-any",
  });
  const canDelete = canOnOwned({
    ownerId: comment.userId,
    own: "comments:delete-own",
    any: "comments:delete-any",
  });

  const handleSave = () => {
    const trimmed = editContent.trim();
    if (!trimmed) {
      return;
    }
    updateCommentMutation.mutate(
      { commentId: comment.id, content: trimmed },
      { onSuccess: () => setIsEditing(false) },
    );
  };

  const handleCancel = () => {
    setEditContent(
      deTokenizeForEditing(
        comment.content,
        new Map(comment.mentions.map((m) => [m.userId, m.username])),
      ),
    );
    setIsEditing(false);
  };

  return (
    <Card.Root mb={3}>
      <Card.Body>
        <HStack align="center" justify="space-between">
          <HStack align="center" gap={2}>
            <Link
              className={authorLinkClass}
              params={{ id: comment.userId }}
              to="/users/$id"
            >
              <Avatar.Root size="sm">
                {comment.userImage && (
                  <Avatar.Image
                    src={comment.userImage}
                    alt={comment.userName}
                  />
                )}
                <Avatar.Fallback name={comment.userName} />
              </Avatar.Root>
              <Text fontSize="sm" fontWeight="semibold">
                {comment.userName}
              </Text>
            </Link>
            <Text color="gray.500" fontSize="xs">
              {formatDateUtc(comment.createdAt)}
            </Text>
          </HStack>
          {(canEdit || canDelete) && (
            <HStack gap={1}>
              {canEdit && (
                <IconButton
                  aria-label="Edit comment"
                  flexShrink={0}
                  onClick={() => {
                    setIsEditing(true);
                  }}
                  size="sm"
                  variant="ghost"
                >
                  <LuPencil />
                </IconButton>
              )}
              {canDelete && (
                <IconButton
                  aria-label="Delete comment"
                  colorScheme="red"
                  flexShrink={0}
                  onClick={onDelete}
                  size="sm"
                  variant="ghost"
                >
                  <LuTrash2 />
                </IconButton>
              )}
            </HStack>
          )}
        </HStack>
        {isEditing && canEdit ? (
          <Box mt={2}>
            <Textarea
              aria-label="Edit comment"
              autoFocus
              mb={2}
              onChange={(e) => {
                setEditContent(e.target.value);
              }}
              value={editContent}
            />
            <HStack gap={2}>
              <Button
                colorPalette="blue"
                disabled={!editContent.trim()}
                loading={updateCommentMutation.isPending}
                onClick={handleSave}
                size="sm"
              >
                Save
              </Button>
              <Button onClick={handleCancel} size="sm" variant="outline">
                Cancel
              </Button>
            </HStack>
          </Box>
        ) : (
          <CommentContent
            content={comment.content}
            mentions={comment.mentions}
          />
        )}
      </Card.Body>
    </Card.Root>
  );
}

function CommentComposer({
  postId,
  currentUserId,
}: {
  postId: number;
  currentUserId: string;
}) {
  const {
    draft: comment,
    clear: clearDraft,
    setDraft,
  } = useCommentDraft(postId);

  const addCommentMutation = useAddComment(postId, currentUserId);

  const handleSubmitComment = () => {
    if (!comment.trim()) {
      return;
    }
    addCommentMutation.mutate(comment.trim(), {
      onSuccess: clearDraft,
    });
  };

  return (
    <Box mb={4}>
      <MentionTextarea
        label="Write a comment"
        onChange={setDraft}
        placeholder="Write a comment… Markdown and @mentions are supported"
        value={comment}
      />
      <Button
        colorScheme="blue"
        disabled={addCommentMutation.isPending || !comment.trim()}
        onClick={handleSubmitComment}
      >
        {addCommentMutation.isPending ? "Adding…" : "Add Comment"}
      </Button>
    </Box>
  );
}

export function Comments({ postId }: CommentsProps) {
  return (
    <Suspense
      fallback={
        <Stack gap={4}>
          <Spinner size="sm" />
          <Text>Loading comments…</Text>
        </Stack>
      }
    >
      <CommentsContent postId={postId} />
    </Suspense>
  );
}
