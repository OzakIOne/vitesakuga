import {
  Portal,
  createListCollection,
  type ComboboxInputValueChangeDetails,
  type ComboboxValueChangeDetails,
} from "@ark-ui/react";
import type { AnyFieldApi } from "@tanstack/react-form";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import {
  LuCamera,
  LuChevronDown,
  LuChevronUp,
  LuImage,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";
import { FieldInfo } from "src/components/form/FieldInfo";
import { FormTextWrapper } from "src/components/form/FieldText";
import { Button } from "src/components/ui/button";
import { Spinner } from "src/components/ui/feedback";
import { Field } from "src/components/ui/field";
import { Box, Grid, HStack } from "src/components/ui/layout";
import { Image } from "src/components/ui/media";
import { NumberInput } from "src/components/ui/number-input";
import { Combobox, FileUpload } from "src/components/ui/overlay";
import { TagInput } from "src/components/ui/tag-input";
import { toaster } from "src/components/ui/toaster";
import { Heading, Text } from "src/components/ui/typography";
import { Video, type VideoRef } from "src/components/videos/Video";
import { VideoMetadataDialog } from "src/components/videos/VideoMetadataDialog";
import { postsKeys } from "src/lib/posts/posts.queries";
import { postQueryDetail } from "src/lib/posts/posts.query-options";
import {
  getImageFileValidationError,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_POST,
  MIN_TEXT_LENGTH,
} from "src/lib/posts/posts.schema";
import { usePostsFns } from "src/lib/server-fns.context";
import { useUploadForm } from "src/lib/upload/useUploadForm";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

const darkMutedTextClass = css.class({
  _dark: {
    color: "$tone-400",
  },
});

const darkSelectedPostBoxClass = css.class({
  _dark: {
    backgroundColor: "$accent-900/30",
  },
});

const twoColGridClass = css.class({
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
});

const fiveColGridClass = css.class({
  gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
});

const imageGridClass = css.class({
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  md: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
});

const fieldsetClass = css.class({
  margin: 0,
  borderWidth: 0,
  padding: 0,
});

const dropzoneIconClass = css.class({
  color: "$neutral-tone-400",
  height: 5,
  width: 5,
});

const cameraIconClass = css.class({
  marginRight: 2,
});

const thumbnailButtonBaseClass = css.class({
  display: "block",
  cursor: "pointer",
  overflow: "hidden",
  borderRadius: "md",
  borderWidth: "4px",
  borderStyle: "solid",
  padding: 0,
  transition: "colors",
  transitionDuration: "200ms",
});

const thumbnailButtonSelectedClass = css.class({
  borderColor: "$accent-500",
});

const thumbnailButtonUnselectedClass = css.class({
  borderColor: "transparent",
  _hover: {
    borderColor: "$tone-300",
  },
  _dark: {
    _hover: {
      borderColor: "$tone-600",
    },
  },
});

const thumbnailImageClass = css.class({
  display: "block",
  width: "full",
});

const imagePreviewClass = css.class({
  aspectRatio: "1 / 1",
  width: "full",
  objectFit: "contain",
});

const truncateClass = css.class({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const darkDangerBoxClass = css.class({
  _dark: {
    backgroundColor: "$danger-950/30",
  },
});

const validationErrorListClass = css.class({
  color: "$danger-700",
  marginTop: 1,
  listStyleType: "disc",
  paddingLeft: 5,
  fontSize: "sm",
});

const fullWidthClass = css.class({
  width: "full",
});

type MetaNumberFieldProps = {
  field: AnyFieldApi;
  label: string;
  inputLabel: string;
};

// Shared NumberInput for the optional numeric metadata pairs: videos use
// season/episode, image posts use volume/chapter. An empty input clears the
// value back to undefined so the key is stripped before schema validation.
function MetaNumberField({ field, label, inputLabel }: MetaNumberFieldProps) {
  return (
    <Field.Root id={field.name} invalid={!field.state.meta.isValid}>
      <Field.Label htmlFor={field.name}>{label}</Field.Label>
      <NumberInput.Root
        allowMouseWheel
        min={1}
        onBlur={field.handleBlur}
        onValueChange={(details) => {
          const parsed = details.valueAsNumber;
          field.handleChange(
            details.value === "" || Number.isNaN(parsed) ? undefined : parsed,
          );
        }}
        step={1}
        value={field.state.value?.toString() ?? ""}
      >
        <NumberInput.Control>
          <NumberInput.Input id={field.name} name={field.name} />
          <NumberInput.DecrementTrigger aria-label={`Decrease ${inputLabel}`} />
          <NumberInput.IncrementTrigger aria-label={`Increase ${inputLabel}`} />
        </NumberInput.Control>
      </NumberInput.Root>
      <FieldInfo field={field} />
    </Field.Root>
  );
}

export const UploadPage = () => {
  const { searchPosts } = usePostsFns();
  const form = useUploadForm();
  const { media } = form;
  const {
    imageFiles,
    imageKeyFor,
    imagePreviewUrlFor,
    imageValidationErrors,
    mediaKind,
    video,
  } = media;

  const videoRef = useRef<VideoRef>(null);

  const handleCapture = async () => {
    const player = videoRef.current;
    if (!player?.media) {
      toaster.create({
        description: "Could not determine the current time from the player.",
        duration: 3000,
        title: "Capture failed",
        type: "error",
      });
      return;
    }
    try {
      await video.captureFrame(player.media.currentTime);
      toaster.create({
        description: "Thumbnail captured successfully.",
        duration: 3000,
        title: "Captured",
        type: "success",
      });
    } catch (error) {
      console.error("Failed to capture thumbnail:", error);
      toaster.create({
        description: "There was an error capturing the frame.",
        duration: 3000,
        title: "Capture failed",
        type: "error",
      });
    }
  };

  const [relatedPostSearch, setRelatedPostSearch] = useState("");
  const [debouncedRelatedPostSearch, setDebouncedRelatedPostSearch] =
    useState("");
  const [selectedPost, setSelectedPost] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const isNumericSearch = /^\d+$/.test(relatedPostSearch.trim());
  const numericId = isNumericSearch ? Number(relatedPostSearch.trim()) : null;
  const relatedPostQuery = relatedPostSearch.trim();
  const isRelatedPostSearchReady =
    relatedPostQuery.length > 2 &&
    !isNumericSearch &&
    relatedPostQuery === debouncedRelatedPostSearch;
  const setDebouncedRelatedPostSearchLater = useDebouncer(
    (query: string) => {
      setDebouncedRelatedPostSearch(query);
    },
    { wait: 500 },
  );

  const { data: relatedPosts, isFetching: isSearchLoading } = useQuery({
    enabled: isRelatedPostSearchReady,
    queryFn: async () =>
      searchPosts({
        data: {
          includePopularTags: true,
          params: {
            dateRange: "all",
            page: 0,
            q: debouncedRelatedPostSearch,
            randomSeed: 0,
            sortBy: "newest",
            tags: [],
            view: "chronological",
          },
        },
      }),
    queryKey: postsKeys.search({
      dateRange: "all",
      page: 0,
      q: debouncedRelatedPostSearch,
      randomSeed: 0,
      sortBy: "newest",
      tags: [],
      view: "chronological",
    }),
  });

  const { data: postById, isFetching: isIdLookupLoading } = useQuery({
    enabled: isNumericSearch && numericId !== null && numericId > 0,
    ...postQueryDetail(numericId ?? -1),
    // A wrong post ID is a definitive 404, not a transient failure: retrying
    // just delays the "no post found" feedback by three failed attempts.
    retry: false,
  });

  const isFetching = isSearchLoading || isIdLookupLoading;

  const relatedPostCollection = useMemo(() => {
    const items = new Map<string, { label: string; value: string }>();
    for (const post of isRelatedPostSearchReady
      ? (relatedPosts?.data ?? [])
      : []) {
      items.set(String(post.id), { label: post.title, value: String(post.id) });
    }
    if (postById) {
      const { id, title } = postById.post;
      items.set(String(id), { label: `${title} (#${id})`, value: String(id) });
    }
    if (selectedPost) {
      items.set(String(selectedPost.id), {
        label: selectedPost.title,
        value: String(selectedPost.id),
      });
    }
    return createListCollection({
      itemToString: (item) => item.label,
      itemToValue: (item) => item.value,
      items: [...items.values()],
    });
  }, [isRelatedPostSearchReady, postById, relatedPosts, selectedPost]);

  const handleRelatedPostInputValueChange = (
    details: ComboboxInputValueChangeDetails,
  ) => {
    if (details.reason === "clear-trigger") {
      setDebouncedRelatedPostSearchLater.cancel();
      setRelatedPostSearch("");
      setDebouncedRelatedPostSearch("");
      setSelectedPost(null);
      form.form.setFieldValue("relatedPostId", undefined);
      return;
    }
    // Ignore programmatic input updates: they carry a stale value and would
    // overwrite the input right after a suggestion is picked. Selections are
    // handled in `handleRelatedPostValueChange`.
    if (details.reason !== "input-change") {
      return;
    }
    setRelatedPostSearch(details.inputValue);
    setSelectedPost(null);
    form.form.setFieldValue("relatedPostId", undefined);
    const query = details.inputValue.trim();
    if (query.length > 2 && !/^\d+$/.test(query)) {
      setDebouncedRelatedPostSearchLater.maybeExecute(query);
      return;
    }
    setDebouncedRelatedPostSearchLater.cancel();
    setDebouncedRelatedPostSearch("");
  };

  const handleRelatedPostValueChange = (
    details: ComboboxValueChangeDetails,
  ) => {
    const item =
      details.items[0] !== undefined
        ? details.items[0]
        : details.value[0]
          ? relatedPostCollection.find(details.value[0])
          : undefined;
    if (!item) {
      return;
    }
    form.form.setFieldValue("relatedPostId", Number(item.value));
    setSelectedPost({ id: Number(item.value), title: item.label });
    setRelatedPostSearch(item.label);
  };

  return (
    <Box maxW="xl" mx="auto" px={4} py={8}>
      <Heading as="h1" mb={6} size="2xl">
        Upload Post
      </Heading>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit();
        }}
      >
        <Box mb={6}>
          <form.form.Field
            name="title"
            validators={{
              onBlur: ({ value }) =>
                value.trim().length < MIN_TEXT_LENGTH
                  ? `Title must be at least ${MIN_TEXT_LENGTH} characters`
                  : undefined,
            }}
          >
            {(field) => (
              <FormTextWrapper field={field} isRequired label="Title" />
            )}
          </form.form.Field>
        </Box>

        <Box mb={6}>
          <form.form.Field
            name="description"
            validators={{
              onBlur: ({ value }) =>
                value.trim().length < MIN_TEXT_LENGTH
                  ? `Description must be at least ${MIN_TEXT_LENGTH} characters`
                  : undefined,
            }}
          >
            {(field) => (
              <FormTextWrapper
                asTextarea
                field={field}
                helper={`A brief description of the animation (${MIN_TEXT_LENGTH} characters minimum)`}
                isRequired
                label="Description"
              />
            )}
          </form.form.Field>
        </Box>

        <Box mb={6}>
          <form.form.Field name="source">
            {(field) => (
              <FormTextWrapper
                field={field}
                helper="Link to the original source (Twitter, YouTube, etc.)"
                inputProps={{ type: "url" }}
                label="Source URL"
              />
            )}
          </form.form.Field>
        </Box>

        <Box mb={6}>
          <form.form.Field name="relatedPostId">
            {(field) => (
              <Field.Root id={field.name} invalid={!field.state.meta.isValid}>
                <Field.Label htmlFor="related-post">Related Post</Field.Label>
                <Field.HelperText>
                  Search by title or enter a post ID
                </Field.HelperText>
                <Combobox.Root
                  closeOnSelect
                  collection={relatedPostCollection}
                  inputValue={relatedPostSearch}
                  onInputValueChange={handleRelatedPostInputValueChange}
                  onValueChange={handleRelatedPostValueChange}
                  selectionBehavior="replace"
                  value={selectedPost ? [String(selectedPost.id)] : []}
                >
                  <Combobox.Control>
                    <Combobox.Input
                      id="related-post"
                      onBlur={field.handleBlur}
                      placeholder="Search by title or enter post ID..."
                    />
                    <Combobox.IndicatorGroup>
                      {isFetching && <Spinner size="sm" />}
                      {selectedPost && <Combobox.ClearTrigger />}
                      <Combobox.Trigger />
                    </Combobox.IndicatorGroup>
                  </Combobox.Control>
                  <Portal>
                    <Combobox.Positioner>
                      <Combobox.Content>
                        <Combobox.ItemGroup>
                          {relatedPostCollection.items.length > 0 ? (
                            relatedPostCollection.items.map((item) => (
                              <Combobox.Item item={item} key={item.value}>
                                <Combobox.ItemText>
                                  {item.label}
                                </Combobox.ItemText>
                              </Combobox.Item>
                            ))
                          ) : (
                            <Combobox.Empty>
                              {relatedPostSearch.length > 0 &&
                              relatedPostSearch.length < 3
                                ? "Type at least 3 characters to search"
                                : isFetching
                                  ? "Searching..."
                                  : "No posts found"}
                            </Combobox.Empty>
                          )}
                        </Combobox.ItemGroup>
                      </Combobox.Content>
                    </Combobox.Positioner>
                  </Portal>
                </Combobox.Root>
                {!isFetching &&
                  isNumericSearch &&
                  numericId !== null &&
                  numericId > 0 &&
                  !postById && (
                    <Text
                      className={darkMutedTextClass}
                      color="gray.500"
                      fontSize="sm"
                      mt={2}
                    >
                      No post found with ID #{numericId}
                    </Text>
                  )}
                {field.state.value && !selectedPost && (
                  <Box
                    bg="blue.50"
                    borderRadius="md"
                    className={darkSelectedPostBoxClass}
                    mt={2}
                    p={2}
                  >
                    <Text fontSize="sm">
                      Selected Post ID: {field.state.value}
                    </Text>
                    <Button
                      mt={1}
                      onClick={() => {
                        field.handleChange(undefined);
                        setSelectedPost(null);
                        setRelatedPostSearch("");
                      }}
                      size="sm"
                    >
                      Clear
                    </Button>
                  </Box>
                )}
                {/* Kept for parity with the previous UI: the combobox input
                    shows the selected title; the hint below confirms the id. */}
                {field.state.value && selectedPost && (
                  <Text
                    className={darkMutedTextClass}
                    color="gray.500"
                    fontSize="sm"
                    mt={2}
                  >
                    Selected Post ID: {field.state.value}
                  </Text>
                )}
              </Field.Root>
            )}
          </form.form.Field>
        </Box>

        <Box mb={6}>
          {/* Videos identify anime source material (season/episode); image
              posts identify manga source material (volume/chapter). */}
          <Grid className={twoColGridClass} gap={4}>
            {mediaKind === "image" ? (
              <>
                <form.form.Field name="volumeNumber">
                  {(field) => (
                    <MetaNumberField
                      field={field}
                      inputLabel="Volume number"
                      label="Volume"
                    />
                  )}
                </form.form.Field>
                <form.form.Field name="chapterNumber">
                  {(field) => (
                    <MetaNumberField
                      field={field}
                      inputLabel="Chapter number"
                      label="Chapter"
                    />
                  )}
                </form.form.Field>
              </>
            ) : (
              <>
                <form.form.Field name="seasonNumber">
                  {(field) => (
                    <MetaNumberField
                      field={field}
                      inputLabel="Season number"
                      label="Season"
                    />
                  )}
                </form.form.Field>
                <form.form.Field name="episodeNumber">
                  {(field) => (
                    <MetaNumberField
                      field={field}
                      inputLabel="Episode number"
                      label="Episode"
                    />
                  )}
                </form.form.Field>
              </>
            )}
          </Grid>
        </Box>

        <Box mb={6}>
          <form.form.Field name="tags">
            {(field) => (
              <Field.Root id={field.name} invalid={!field.state.meta.isValid}>
                <Field.Label htmlFor="post-tags">Tags</Field.Label>
                <TagInput
                  inputId="post-tags"
                  onChange={(newTags) => {
                    field.handleChange(newTags);
                  }}
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.form.Field>
        </Box>

        <Box mb={6}>
          <fieldset className={fieldsetClass}>
            <Text as="legend" fontSize="sm" fontWeight="medium">
              Post type
            </Text>
            <HStack gap={2}>
              <Button
                colorPalette="blue"
                aria-pressed={mediaKind === "video"}
                onClick={() => {
                  media.setMediaKind("video");
                }}
                size="sm"
                variant={mediaKind === "video" ? "solid" : "outline"}
              >
                Video
              </Button>
              <Button
                colorPalette="blue"
                aria-pressed={mediaKind === "image"}
                onClick={() => {
                  media.setMediaKind("image");
                }}
                size="sm"
                variant={mediaKind === "image" ? "solid" : "outline"}
              >
                Image
              </Button>
            </HStack>
          </fieldset>
        </Box>

        {mediaKind === "video" ? (
          <Box mb={6}>
            <form.form.Field name="videoKey">
              {(field) => (
                <>
                  <Field.Root required>
                    <Field.Label htmlFor="video-upload">
                      Video <Field.RequiredIndicator />
                    </Field.Label>
                    <FileUpload.Root
                      accept={["video/*,.mkv"]}
                      alignItems="stretch"
                      maxW="xl"
                      onFileChange={async (details) => {
                        const file = details.acceptedFiles[0] || null;
                        if (file) {
                          await video.selectFile(file);
                        } else {
                          video.clearFile();
                        }
                      }}
                    >
                      <FileUpload.HiddenInput id="video-upload" />
                      {!video.videoFile && (
                        <>
                          <FileUpload.Dropzone minHeight="32">
                            <LuUpload className={dropzoneIconClass} />
                            <FileUpload.DropzoneContent>
                              <Box>Drag and drop files here</Box>
                              <Box color="fg.muted">.mp4, .mov, .mkv</Box>
                            </FileUpload.DropzoneContent>
                          </FileUpload.Dropzone>
                          {form.previousVideoName && (
                            <Text color="gray.500" fontSize="sm" mt={1}>
                              Previously selected: {form.previousVideoName}
                            </Text>
                          )}
                        </>
                      )}
                      <FileUpload.List clearable showSize />
                    </FileUpload.Root>
                    {video.previewUrl && (
                      <>
                        <Video
                          bypass
                          frameRate={video.frameRate ?? undefined}
                          ref={videoRef}
                          url={video.previewUrl}
                        />
                        <Box mt={4}>
                          <Box
                            alignItems="center"
                            display="flex"
                            justifyContent="space-between"
                            mb={2}
                          >
                            <Text fontWeight="bold">Select Thumbnail:</Text>
                            <HStack gap={2}>
                              <VideoMetadataDialog
                                metadata={video.videoMetadata}
                              />
                              <Button
                                onClick={handleCapture}
                                size="sm"
                                variant="outline"
                              >
                                <LuCamera className={cameraIconClass} />
                                Capture Current Frame
                              </Button>
                            </HStack>
                          </Box>
                          {video.thumbnails.length > 0 && (
                            <Grid className={fiveColGridClass} gap={2}>
                              {video.thumbnails.map((thumb, index) => {
                                const isSelected =
                                  video.selectedThumbnailIndex === index;
                                return (
                                  <button
                                    aria-pressed={isSelected}
                                    className={cx(
                                      thumbnailButtonBaseClass,
                                      isSelected
                                        ? thumbnailButtonSelectedClass
                                        : thumbnailButtonUnselectedClass,
                                    )}
                                    key={thumb.url}
                                    onClick={() => {
                                      video.selectThumbnail(index);
                                    }}
                                    type="button"
                                  >
                                    <Image
                                      alt={`Thumbnail ${index + 1}`}
                                      className={thumbnailImageClass}
                                      src={thumb.url}
                                    />
                                  </button>
                                );
                              })}
                            </Grid>
                          )}
                        </Box>
                      </>
                    )}
                    <FieldInfo field={field} />
                  </Field.Root>
                </>
              )}
            </form.form.Field>
          </Box>
        ) : (
          <Box mb={6}>
            <form.form.Field name="images">
              {(field) => (
                <Field.Root required>
                  <Field.Label htmlFor="image-upload">
                    Images <Field.RequiredIndicator />
                  </Field.Label>
                  <Field.HelperText>
                    Select up to {MAX_IMAGES_PER_POST} images. The first image
                    is the default post thumbnail.
                  </Field.HelperText>
                  <Text color="red.600" fontSize="sm" mt={1}>
                    Please do not abuse multi-image uploads. Abuse will be
                    sanctioned.
                  </Text>
                  <FileUpload.Root
                    accept={["image/*"]}
                    alignItems="stretch"
                    acceptedFiles={imageFiles}
                    maxFileSize={MAX_IMAGE_SIZE_BYTES}
                    maxFiles={MAX_IMAGES_PER_POST}
                    maxW="xl"
                    onFileChange={(details) => {
                      media.onImageFilesChange({
                        acceptedFiles: details.acceptedFiles,
                        rejectedFiles: details.rejectedFiles,
                      });
                      field.handleChange(
                        details.acceptedFiles.length > 0
                          ? details.acceptedFiles
                          : undefined,
                      );
                    }}
                    validate={(file) =>
                      getImageFileValidationError(file)
                        ? ["INVALID_IMAGE"]
                        : null
                    }
                  >
                    <FileUpload.HiddenInput id="image-upload" />
                    {imageFiles.length < MAX_IMAGES_PER_POST && (
                      <FileUpload.Dropzone minHeight="32">
                        <LuImage className={dropzoneIconClass} />
                        <FileUpload.DropzoneContent>
                          <Box>Drag and drop images here</Box>
                          <Box color="fg.muted">
                            {".jpg, .png, .webp (10 MB each, " +
                              MAX_IMAGES_PER_POST +
                              " max)"}
                          </Box>
                        </FileUpload.DropzoneContent>
                      </FileUpload.Dropzone>
                    )}
                  </FileUpload.Root>
                  {imageFiles.length > 0 && (
                    <Grid className={imageGridClass} gap={3} mt={3}>
                      {imageFiles.map((file, index) => {
                        const isDefaultThumbnail = index === 0;
                        const previewUrl = imagePreviewUrlFor(file);
                        const imageKey = imageKeyFor(file);
                        return (
                          <Box
                            border="1px"
                            borderColor={
                              isDefaultThumbnail ? "blue.500" : "gray.200"
                            }
                            borderRadius="md"
                            key={imageKey}
                            overflow="hidden"
                            p={2}
                          >
                            {previewUrl && (
                              <Image
                                alt={"Preview of " + file.name}
                                className={imagePreviewClass}
                                src={previewUrl}
                              />
                            )}
                            <Text
                              className={truncateClass}
                              fontSize="sm"
                              mt={2}
                              title={file.name}
                            >
                              {file.name}
                            </Text>
                            <Text
                              color={
                                isDefaultThumbnail ? "blue.600" : "gray.500"
                              }
                              fontSize="xs"
                              mt={1}
                            >
                              {isDefaultThumbnail
                                ? "Default thumbnail"
                                : "Image " + (index + 1)}
                            </Text>
                            <HStack gap={1} mt={2}>
                              <Button
                                aria-label={"Move " + file.name + " earlier"}
                                disabled={index === 0}
                                onClick={() =>
                                  media.moveImage(index, index - 1)
                                }
                                size="xs"
                                variant="outline"
                              >
                                <LuChevronUp />
                              </Button>
                              <Button
                                aria-label={"Move " + file.name + " later"}
                                disabled={index === imageFiles.length - 1}
                                onClick={() =>
                                  media.moveImage(index, index + 1)
                                }
                                size="xs"
                                variant="outline"
                              >
                                <LuChevronDown />
                              </Button>
                              <Button
                                aria-label={"Remove " + file.name}
                                colorPalette="red"
                                onClick={() => media.removeImage(index)}
                                size="xs"
                                variant="ghost"
                              >
                                <LuTrash2 />
                              </Button>
                            </HStack>
                          </Box>
                        );
                      })}
                    </Grid>
                  )}
                  {imageValidationErrors.length > 0 && (
                    <Box
                      aria-live="polite"
                      bg="red.50"
                      borderRadius="md"
                      className={darkDangerBoxClass}
                      mt={3}
                      p={3}
                    >
                      <Text color="red.700" fontSize="sm" fontWeight="medium">
                        Some images were not added:
                      </Text>
                      <ul className={validationErrorListClass}>
                        {imageValidationErrors.map(({ fileKey, message }) => (
                          <li key={fileKey}>{message}</li>
                        ))}
                      </ul>
                    </Box>
                  )}
                  <FieldInfo field={field} />
                </Field.Root>
              )}
            </form.form.Field>
          </Box>
        )}

        <form.form.Subscribe
          selector={(state) => [
            state.canSubmit,
            state.isSubmitting,
            state.isPristine,
          ]}
        >
          {([canSubmit, isFormSubmitting, isPristine]) => (
            <Button
              colorScheme="blue"
              disabled={
                !canSubmit ||
                isPristine ||
                // The presign + direct-to-R2 PUT run before form submission,
                // so the hook's pending state must disable the button too.
                form.isSubmitting === true ||
                (mediaKind === "video"
                  ? !video.videoFile
                  : imageFiles.length === 0)
              }
              loading={isFormSubmitting === true || form.isSubmitting === true}
              className={fullWidthClass}
              type="submit"
            >
              {isFormSubmitting || form.isSubmitting
                ? "Uploading..."
                : "Upload"}
            </Button>
          )}
        </form.form.Subscribe>

        <form.form.Subscribe selector={(state) => state.errors}>
          {(errors) =>
            errors.length > 0 ? (
              <Text color="red.500" fontSize="sm" mt={2}>
                {errors.join(", ")}
              </Text>
            ) : null
          }
        </form.form.Subscribe>
      </form>
    </Box>
  );
};
