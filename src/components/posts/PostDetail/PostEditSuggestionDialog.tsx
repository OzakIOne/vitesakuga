import { Portal } from "@ark-ui/react";
import { Schema } from "effect";
import { useState } from "react";
import { Button } from "src/components/ui/button";
import { Alert } from "src/components/ui/feedback";
import { Field, Input, Textarea } from "src/components/ui/field";
import { HStack, Stack } from "src/components/ui/layout";
import { Dialog } from "src/components/ui/overlay";
import { Text } from "src/components/ui/typography";
import { useProposeEdit } from "src/lib/post-edits/post-edits.hooks";
import {
  postEditPayloadSchema,
  type PostEditPayload,
} from "src/lib/post-edits/post-edits.schema";
import { MIN_TEXT_LENGTH } from "src/lib/posts/posts.schema";
import type { fetchPostDetail } from "src/lib/posts/posts.service";
import { css } from "src/styles/css";

import {
  PostSeriesMetadataFields,
  toSeriesDraft,
  type SeriesDraft,
} from "./post-series-metadata-fields";

const dialogContentClass = css.class({
  maxHeight: "90vh",
  overflowY: "auto",
});

const reviewContainerClass = css.class({
  overflow: "hidden",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  fontSize: "sm",
  _dark: {
    borderColor: "$tone-700",
  },
});

const reviewHeaderRowClass = css.class({
  display: "grid",
  gridTemplateColumns: "minmax(7rem, 0.7fr) 1fr 1fr",
  gap: 2,
  backgroundColor: "$tone-50",
  paddingInline: 3,
  paddingBlock: 2,
  fontWeight: "medium",
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const reviewRowClass = css.class({
  display: "grid",
  gridTemplateColumns: "minmax(7rem, 0.7fr) 1fr 1fr",
  gap: 2,
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "$tone-200",
  paddingInline: 3,
  paddingBlock: 2,
  _dark: {
    borderTopColor: "$tone-700",
  },
});

const reviewLabelClass = css.class({
  fontWeight: "medium",
});

const reviewCurrentValueClass = css.class({
  color: "$danger-700",
  overflowWrap: "break-word",
  _dark: {
    color: "$danger-300",
  },
});

const reviewSuggestedValueClass = css.class({
  color: "$success-700",
  overflowWrap: "break-word",
  _dark: {
    color: "$success-300",
  },
});

type Post = Awaited<ReturnType<typeof fetchPostDetail>>["post"];

const FIELD_LABELS = {
  animeTitle: "Anime title",
  chapterNumber: "Chapter",
  description: "Description",
  episodeNumber: "Episode",
  seasonNumber: "Season",
  source: "Source URL",
  title: "Title",
  volumeNumber: "Volume",
} as const satisfies Record<keyof PostEditPayload, string>;

type FieldKey = keyof typeof FIELD_LABELS;
type Draft = Record<FieldKey, string>;

export const FIELD_KEYS = [
  "animeTitle",
  "chapterNumber",
  "description",
  "episodeNumber",
  "seasonNumber",
  "source",
  "title",
  "volumeNumber",
] as const satisfies ReadonlyArray<FieldKey>;

const toDraft = (post: Post) => {
  const series = toSeriesDraft(post);
  return {
    animeTitle: series.animeTitle,
    chapterNumber: series.chapterNumber,
    description: post.description,
    episodeNumber: series.episodeNumber,
    seasonNumber: series.seasonNumber,
    source: post.source ?? "",
    title: post.title,
    volumeNumber: series.volumeNumber,
  } satisfies Draft;
};

const displayValue = (value: string): string => value.trim() || "Empty";

type PostEditSuggestionDialogProps = {
  onCancel: () => void;
  post: Post;
};

export function PostEditSuggestionDialog({
  onCancel,
  post,
}: PostEditSuggestionDialogProps) {
  const [draft, setDraft] = useState(() => toDraft(post));
  const [error, setError] = useState<string | null>(null);
  const submitSuggestion = useProposeEdit(post.id);
  const original = toDraft(post);
  const changedFields = FIELD_KEYS.filter(
    (key) => draft[key] !== original[key],
  );

  const setField = (key: FieldKey, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const buildPayload = (): PostEditPayload | null => {
    const payload: Partial<Record<FieldKey, string | number | null>> = {};
    for (const key of changedFields) {
      const value = draft[key].trim();
      if (key === "title" || key === "description") {
        if (value.length < MIN_TEXT_LENGTH) {
          setError(
            `${FIELD_LABELS[key]} must be at least ${MIN_TEXT_LENGTH} characters.`,
          );
          return null;
        }
        payload[key] = value;
        continue;
      }
      if (key === "source") {
        if (value && !/^https?:\/\//.test(value)) {
          setError("Source URL must start with http:// or https://.");
          return null;
        }
        payload[key] = value || null;
        continue;
      }
      if (key.endsWith("Number")) {
        if (!value) {
          payload[key] = null;
          continue;
        }
        const number = Number(value);
        if (!Number.isFinite(number)) {
          setError(`${FIELD_LABELS[key]} must be a number.`);
          return null;
        }
        payload[key] = number;
        continue;
      }
      payload[key] = value || null;
    }
    return changedFields.length > 0
      ? Schema.decodeUnknownSync(postEditPayloadSchema)(payload)
      : null;
  };

  const handleSubmit = () => {
    const payload = buildPayload();
    if (!payload) {
      setError((current) => current ?? "Make at least one change first.");
      return;
    }
    submitSuggestion.mutate(
      { operationKey: crypto.randomUUID(), payload },
      { onSuccess: onCancel },
    );
  };

  return (
    <Dialog.Root
      defaultOpen
      onEscapeKeyDown={onCancel}
      onInteractOutside={onCancel}
      onOpenChange={(details) => {
        if (!details.open) onCancel();
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className={dialogContentClass} maxW="xl">
            <Dialog.Header>
              <Dialog.Title>Suggest an edit</Dialog.Title>
              <Dialog.CloseTrigger onClick={onCancel} />
            </Dialog.Header>
            <Dialog.Body>
              <Stack align="stretch" gap={4}>
                <Text color="gray.500" fontSize="sm">
                  Improve this post&apos;s metadata. Your suggestion will be
                  reviewed by uploaders, the post owner, or staff.
                </Text>

                <Stack align="stretch" gap={3}>
                  <Field.Root>
                    <Field.Label htmlFor="suggest-edit-title">
                      Title
                    </Field.Label>
                    <Input
                      id="suggest-edit-title"
                      onChange={(event) =>
                        setField("title", event.target.value)
                      }
                      value={draft.title}
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label htmlFor="suggest-edit-description">
                      Description
                    </Field.Label>
                    <Textarea
                      id="suggest-edit-description"
                      onChange={(event) =>
                        setField("description", event.target.value)
                      }
                      value={draft.description}
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label htmlFor="suggest-edit-source">
                      Source URL
                    </Field.Label>
                    <Input
                      id="suggest-edit-source"
                      onChange={(event) =>
                        setField("source", event.target.value)
                      }
                      placeholder="https://..."
                      value={draft.source}
                    />
                  </Field.Root>
                  <PostSeriesMetadataFields
                    disabled={submitSuggestion.isPending}
                    draft={{
                      animeTitle: draft.animeTitle,
                      chapterNumber: draft.chapterNumber,
                      episodeNumber: draft.episodeNumber,
                      seasonNumber: draft.seasonNumber,
                      sourceType: "",
                      volumeNumber: draft.volumeNumber,
                    }}
                    hideSourceType
                    idPrefix="suggest-edit"
                    onChange={(field: keyof SeriesDraft, value: string) => {
                      if (field !== "sourceType") {
                        setField(field, value);
                      }
                    }}
                  />
                </Stack>

                <Stack align="stretch" gap={2}>
                  <Text fontWeight="bold">Review changes</Text>
                  {changedFields.length === 0 ? (
                    <Text color="gray.500" fontSize="sm">
                      No changes yet.
                    </Text>
                  ) : (
                    <div className={reviewContainerClass}>
                      <div className={reviewHeaderRowClass}>
                        <span>Field</span>
                        <span>Current</span>
                        <span>Suggested</span>
                      </div>
                      {changedFields.map((key) => (
                        <div className={reviewRowClass} key={key}>
                          <span className={reviewLabelClass}>
                            {FIELD_LABELS[key]}
                          </span>
                          <span className={reviewCurrentValueClass}>
                            {displayValue(original[key])}
                          </span>
                          <span className={reviewSuggestedValueClass}>
                            {displayValue(draft[key])}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Stack>
                {error && <Alert.Root status="error">{error}</Alert.Root>}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <HStack gap={2}>
                <Button
                  disabled={submitSuggestion.isPending}
                  loading={submitSuggestion.isPending}
                  onClick={handleSubmit}
                >
                  Submit suggestion
                </Button>
                <Button
                  disabled={submitSuggestion.isPending}
                  onClick={onCancel}
                  variant="ghost"
                >
                  Cancel
                </Button>
              </HStack>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

export { FIELD_LABELS };
