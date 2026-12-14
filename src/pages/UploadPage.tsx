/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { type Route, Router } from "sigil/router";
import { postDetailRoute, type uploadRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { createVideoUploadUrl } from "src/lib/api/posts";
import {
  getImageFileValidationError,
  MAX_IMAGES_PER_POST,
  MAX_VIDEO_SIZE_BYTES,
  MIN_TEXT_LENGTH,
} from "src/lib/posts/posts.schema";
import {
  buildFormData,
  generateThumbnails,
  getImageDimensions,
} from "src/lib/upload/upload.processor";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge, Spinner } from "src/ui/feedback";
import { Field, Input, Select, Textarea } from "src/ui/field";

const containerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "3xl",
  paddingBlock: "8",
  paddingInline: "4",
  width: "full",
});

const headerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const formClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "5",
  padding: "6",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const modeRowClass = css.class({
  display: "flex",
  gap: "2",
});

const twoColGridClass = css.class({
  display: "grid",
  gap: "4",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
});

const fileListClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "2",
});

const fileRowClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  justifyContent: "space-between",
  gap: "2",
  paddingBlock: "2",
  paddingInline: "3",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
  },
});

const fileNameClass = css.class({
  color: "$tone-800",
  fontSize: "sm",
  wordBreak: "break-all",
  _dark: {
    color: "$tone-200",
  },
});

const footerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "space-between",
  gap: "3",
});

const statusRowClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "flex",
  fontSize: "sm",
  gap: "2",
  _dark: {
    color: "$tone-400",
  },
});

const fileInputClass = css.class({
  color: "$tone-700",
  fontSize: "sm",
  width: "full",
  _dark: {
    color: "$tone-300",
  },
});

const MediaKindSchema = Schema.Literals(["video", "image"]);
const SourceTypeChoiceSchema = Schema.Literals(["", "movie", "tv_series"]);

const UploadFormStateSchema = Schema.Struct({
  animator: Schema.String,
  description: Schema.String,
  episodeNumber: Schema.String,
  imageNames: Schema.Array(Schema.String),
  mediaKind: MediaKindSchema,
  seasonNumber: Schema.String,
  seriesTitle: Schema.String,
  source: Schema.String,
  sourceType: SourceTypeChoiceSchema,
  statusText: Schema.String,
  tags: Schema.String,
  thumbnailName: Schema.NullOr(Schema.String),
  title: Schema.String,
  validationError: Schema.NullOr(Schema.String),
  videoName: Schema.NullOr(Schema.String),
});

const UploadSuccessResponseSchema = Schema.Struct({
  id: Schema.Number,
});

const UploadErrorResponseSchema = Schema.Struct({
  error: Schema.Struct({
    message: Schema.String,
    tag: Schema.String,
  }),
});

const makeOperationKey = (): string =>
  `up_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

const parseOptionalInt = (raw: string): number | undefined => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const buildTagList = (rawTags: string, animator: string) => {
  const parts = rawTags
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  const trimmedAnimator = animator.trim();
  if (trimmedAnimator.length > 0) {
    parts.push(trimmedAnimator);
  }
  const unique = Array.from(new Set(parts));
  return unique.map((name) => ({ name }));
};

export default (_match: Route.MatchHandle<typeof uploadRoute>) =>
  Effect.gen(function* () {
    const router = yield* Router;
    const toaster = yield* ToasterService;

    let selectedVideoFile: File | null = null;
    let selectedThumbnailFile: File | null = null;
    let selectedImageFiles: Array<File> = [];

    const formMachine = valueMachine({
      events: {
        SetAnimator: { animator: Schema.String },
        SetDescription: { description: Schema.String },
        SetEpisodeNumber: { episodeNumber: Schema.String },
        SetImageNames: { imageNames: Schema.Array(Schema.String) },
        SetMediaKind: { mediaKind: MediaKindSchema },
        SetSeasonNumber: { seasonNumber: Schema.String },
        SetSeriesTitle: { seriesTitle: Schema.String },
        SetSource: { source: Schema.String },
        SetSourceType: { sourceType: SourceTypeChoiceSchema },
        SetStatusText: { statusText: Schema.String },
        SetTags: { tags: Schema.String },
        SetThumbnailName: { thumbnailName: Schema.NullOr(Schema.String) },
        SetTitle: { title: Schema.String },
        SetValidationError: { validationError: Schema.NullOr(Schema.String) },
        SetVideoName: { videoName: Schema.NullOr(Schema.String) },
      },
      initial: {
        animator: "",
        description: "",
        episodeNumber: "",
        imageNames: [],
        mediaKind: "video" as const,
        seasonNumber: "",
        seriesTitle: "",
        source: "",
        sourceType: "" as const,
        statusText: "",
        tags: "",
        thumbnailName: null,
        title: "",
        validationError: null,
        videoName: null,
      },
      name: "upload-post-form",
      on: {
        SetAnimator: (state, { animator }) => ({ ...state, animator }),
        SetDescription: (state, { description }) => ({
          ...state,
          description,
          validationError: null,
        }),
        SetEpisodeNumber: (state, { episodeNumber }) => ({
          ...state,
          episodeNumber,
        }),
        SetImageNames: (state, { imageNames }) => ({
          ...state,
          imageNames,
          validationError: null,
        }),
        SetMediaKind: (state, { mediaKind }) => ({
          ...state,
          mediaKind,
          validationError: null,
        }),
        SetSeasonNumber: (state, { seasonNumber }) => ({
          ...state,
          seasonNumber,
        }),
        SetSeriesTitle: (state, { seriesTitle }) => ({ ...state, seriesTitle }),
        SetSource: (state, { source }) => ({ ...state, source }),
        SetSourceType: (state, { sourceType }) => ({ ...state, sourceType }),
        SetStatusText: (state, { statusText }) => ({ ...state, statusText }),
        SetTags: (state, { tags }) => ({ ...state, tags }),
        SetThumbnailName: (state, { thumbnailName }) => ({
          ...state,
          thumbnailName,
          validationError: null,
        }),
        SetTitle: (state, { title }) => ({
          ...state,
          title,
          validationError: null,
        }),
        SetValidationError: (state, { validationError }) => ({
          ...state,
          validationError,
        }),
        SetVideoName: (state, { videoName }) => ({
          ...state,
          validationError: null,
          videoName,
        }),
      },
      schema: UploadFormStateSchema,
    });

    const form = yield* useMachine(formMachine);

    const initialPostId: number | null = null;
    const submitMachine = valueMachine({
      events: {},
      initial: initialPostId,
      name: "upload-post-submit",
      schema: Schema.NullOr(Schema.Number),
      task: {
        error: Schema.String,
        run: () =>
          Effect.gen(function* () {
            const values = form.value();
            const title = values.title.trim();
            const description = values.description.trim();

            if (title.length < MIN_TEXT_LENGTH) {
              return yield* Effect.fail(
                `Title must be at least ${MIN_TEXT_LENGTH} characters.`,
              );
            }
            if (description.length < MIN_TEXT_LENGTH) {
              return yield* Effect.fail(
                `Description must be at least ${MIN_TEXT_LENGTH} characters.`,
              );
            }

            const operationKey = makeOperationKey();
            const tags = buildTagList(values.tags, values.animator);
            const animeTitle =
              values.seriesTitle.trim().length > 0
                ? values.seriesTitle.trim()
                : undefined;
            const sourceType =
              values.sourceType !== "" ? values.sourceType : undefined;
            const seasonNumber = parseOptionalInt(values.seasonNumber);
            const episodeNumber = parseOptionalInt(values.episodeNumber);
            const source =
              values.source.trim().length > 0
                ? values.source.trim()
                : undefined;

            let formData: FormData;

            if (values.mediaKind === "video") {
              const videoFile = selectedVideoFile;
              if (videoFile === null) {
                return yield* Effect.fail("Select a video file to upload.");
              }
              if (videoFile.size > MAX_VIDEO_SIZE_BYTES) {
                return yield* Effect.fail(
                  `Video exceeds maximum size of ${MAX_VIDEO_SIZE_BYTES / (1024 * 1024)} MB.`,
                );
              }

              let thumbnailFile = selectedThumbnailFile;
              if (thumbnailFile === null) {
                form.send.SetStatusText({
                  statusText: "Generating thumbnail from video...",
                });
                const generated = yield* Effect.tryPromise({
                  catch: (err) =>
                    err instanceof Error
                      ? err.message
                      : "Could not generate a JPEG thumbnail. Please attach one manually.",
                  try: () => generateThumbnails(videoFile, [1]),
                });
                const firstThumb = generated[0];
                if (firstThumb === undefined) {
                  return yield* Effect.fail(
                    "Could not generate a JPEG thumbnail. Please attach one manually.",
                  );
                }
                URL.revokeObjectURL(firstThumb.url);
                thumbnailFile = firstThumb.file;
              }

              form.send.SetStatusText({
                statusText: "Requesting upload URL...",
              });
              const presigned = yield* createVideoUploadUrl({
                fileName: videoFile.name,
                operationKey,
              }).pipe(Effect.mapError((error) => error.message));

              form.send.SetStatusText({
                statusText: "Uploading video directly to storage...",
              });
              const putResponse = yield* Effect.tryPromise({
                catch: () =>
                  "Direct video upload failed due to a network error.",
                try: () =>
                  fetch(presigned.url, {
                    body: videoFile,
                    headers: presigned.requiredHeaders,
                    method: "PUT",
                  }),
              });
              if (!putResponse.ok) {
                return yield* Effect.fail(
                  `Storage upload failed with status ${putResponse.status}.`,
                );
              }

              formData = buildFormData({
                animeTitle,
                description,
                episodeNumber,
                operationKey,
                seasonNumber,
                source,
                sourceType,
                tags,
                thumbnail: thumbnailFile,
                title,
                videoKey: presigned.key,
              });
            } else {
              if (selectedImageFiles.length === 0) {
                return yield* Effect.fail("Select at least one image.");
              }
              if (selectedImageFiles.length > MAX_IMAGES_PER_POST) {
                return yield* Effect.fail(
                  `At most ${MAX_IMAGES_PER_POST} images are allowed per post.`,
                );
              }

              form.send.SetStatusText({
                statusText: "Reading image dimensions...",
              });
              const imageDimensions = yield* Effect.tryPromise({
                catch: () => "Could not read image dimensions.",
                try: () =>
                  Promise.all(
                    selectedImageFiles.map((file) => getImageDimensions(file)),
                  ),
              });

              formData = buildFormData({
                animeTitle,
                description,
                episodeNumber,
                imageDimensions,
                images: selectedImageFiles,
                operationKey,
                seasonNumber,
                source,
                sourceType,
                tags,
                title,
              });
            }

            form.send.SetStatusText({
              statusText: "Confirming post upload...",
            });
            const confirmResponse = yield* Effect.tryPromise({
              catch: () => "Upload confirmation request failed.",
              try: () =>
                fetch("/api/upload", {
                  body: formData,
                  method: "POST",
                }),
            });

            const json: unknown = yield* Effect.tryPromise({
              catch: () => "Invalid response from upload server.",
              try: () => confirmResponse.json(),
            });

            if (!confirmResponse.ok) {
              const parsedError = Schema.decodeUnknownOption(
                UploadErrorResponseSchema,
              )(json);
              return yield* Effect.fail(
                parsedError._tag === "Some"
                  ? parsedError.value.error.message
                  : `Upload failed with status ${confirmResponse.status}.`,
              );
            }

            const parsedSuccess = Schema.decodeUnknownOption(
              UploadSuccessResponseSchema,
            )(json);
            if (parsedSuccess._tag === "None") {
              return yield* Effect.fail("Upload response missing post ID.");
            }

            const postId = parsedSuccess.value.id;
            form.send.SetStatusText({ statusText: "" });
            toaster.push({
              kind: "success",
              title: "Post uploaded",
            });
            yield* router.navigate(postDetailRoute, {
              params: { postId },
            });
            return postId;
          }).pipe(
            Effect.tapError((message) =>
              Effect.sync(() => {
                form.send.SetStatusText({ statusText: "" });
                form.send.SetValidationError({ validationError: message });
                toaster.push({
                  description: message,
                  kind: "error",
                  title: "Upload failed",
                });
              }),
            ),
          ),
        success: Schema.Number,
      },
    });

    const uploader = yield* useMachine(submitMachine);

    const handleVideoChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const file = event.currentTarget.files?.[0] ?? null;
      selectedVideoFile = file;
      form.send.SetVideoName({ videoName: file ? file.name : null });
    };

    const handleThumbnailChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const file = event.currentTarget.files?.[0] ?? null;
      selectedThumbnailFile = file;
      form.send.SetThumbnailName({ thumbnailName: file ? file.name : null });
    };

    const handleImagesChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const files = Array.from(event.currentTarget.files ?? []);
      const valid: Array<File> = [];
      let firstError: string | null = null;
      for (const file of files.slice(0, MAX_IMAGES_PER_POST)) {
        const err = getImageFileValidationError(file);
        if (err !== undefined) {
          firstError ??= `${file.name}: ${err}`;
        } else {
          valid.push(file);
        }
      }
      selectedImageFiles = valid;
      form.send.SetImageNames({ imageNames: valid.map((file) => file.name) });
      if (firstError !== null) {
        form.send.SetValidationError({ validationError: firstError });
      }
    };

    const removeImageAt = (index: number) => {
      selectedImageFiles = selectedImageFiles.filter((_, idx) => idx !== index);
      form.send.SetImageNames({
        imageNames: selectedImageFiles.map((file) => file.name),
      });
    };

    const handleSubmit = (event: SubmitEvent) => {
      event.preventDefault();
      uploader.run();
    };

    return (
      <section class={containerClass}>
        <header class={headerClass}>
          <h1 class={titleClass}>Upload Post</h1>
          <p class={subtitleClass}>
            Share an animation clip (direct-to-R2 video) or an image gallery.
          </p>
        </header>

        <form class={formClass} onSubmit={handleSubmit}>
          <div class={modeRowClass}>
            <Button
              disabled={() => uploader.running()}
              onClick={() => form.send.SetMediaKind({ mediaKind: "video" })}
              size="sm"
              variant="solid"
            >
              {() =>
                form.value().mediaKind === "video"
                  ? "Video Post (Selected)"
                  : "Video Post"
              }
            </Button>
            <Button
              disabled={() => uploader.running()}
              onClick={() => form.send.SetMediaKind({ mediaKind: "image" })}
              size="sm"
              variant="outline"
            >
              {() =>
                form.value().mediaKind === "image"
                  ? "Image Gallery (Selected)"
                  : "Image Gallery"
              }
            </Button>
          </div>

          <Show when={() => form.value().validationError !== null}>
            <Alert status="error" title="Upload error">
              {() => form.value().validationError ?? ""}
            </Alert>
          </Show>

          <Show when={() => form.value().mediaKind === "video"}>
            <Field
              helper="MP4, MKV, MOV, AVI, WMV, or FLV up to 200 MB."
              htmlFor="upload-video"
              label="Video file"
              required
            >
              <input
                accept="video/*,.mp4,.mkv,.mov,.avi,.wmv,.flv"
                class={fileInputClass}
                disabled={() => uploader.running()}
                id="upload-video"
                onChange={handleVideoChange}
                type="file"
              />
            </Field>
            <Show when={() => form.value().videoName !== null}>
              <Badge tone="accent">{() => form.value().videoName ?? ""}</Badge>
            </Show>

            <Field
              helper="Optional JPEG thumbnail. If omitted, a frame is captured automatically."
              htmlFor="upload-thumbnail"
              label="Custom thumbnail (JPEG)"
            >
              <input
                accept="image/jpeg,.jpg,.jpeg"
                class={fileInputClass}
                disabled={() => uploader.running()}
                id="upload-thumbnail"
                onChange={handleThumbnailChange}
                type="file"
              />
            </Field>
          </Show>

          <Show when={() => form.value().mediaKind === "image"}>
            <Field
              helper={`Up to ${MAX_IMAGES_PER_POST} JPEG, PNG, or WebP images (max 10 MB each).`}
              htmlFor="upload-images"
              label="Image files"
              required
            >
              <input
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                class={fileInputClass}
                disabled={() => uploader.running()}
                id="upload-images"
                multiple
                onChange={handleImagesChange}
                type="file"
              />
            </Field>

            <div class={fileListClass}>
              <For each={() => form.value().imageNames}>
                {(name, index) => (
                  <div class={fileRowClass}>
                    <span class={fileNameClass}>
                      {() => `${index() + 1}. ${name}`}
                    </span>
                    <Button
                      disabled={() => uploader.running()}
                      onClick={() => removeImageAt(index())}
                      size="xs"
                      variant="ghost"
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </For>
            </div>
          </Show>

          <Field htmlFor="upload-title" label="Title" required>
            <Input
              disabled={() => uploader.running()}
              id="upload-title"
              onInput={(event) => {
                if (event.currentTarget instanceof HTMLInputElement) {
                  form.send.SetTitle({ title: event.currentTarget.value });
                }
              }}
              placeholder="e.g. Mob Psycho 100 II — Shimazaki fight cut"
              required
              value={() => form.value().title}
            />
          </Field>

          <Field htmlFor="upload-description" label="Description" required>
            <Textarea
              disabled={() => uploader.running()}
              id="upload-description"
              onInput={(event) => {
                if (event.currentTarget instanceof HTMLTextAreaElement) {
                  form.send.SetDescription({
                    description: event.currentTarget.value,
                  });
                }
              }}
              placeholder="Describe the animation, effects, timing, or production notes..."
              required
              rows={4}
              value={() => form.value().description}
            />
          </Field>

          <div class={twoColGridClass}>
            <Field htmlFor="upload-series" label="Series title">
              <Input
                disabled={() => uploader.running()}
                id="upload-series"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetSeriesTitle({
                      seriesTitle: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="Anime or series name"
                value={() => form.value().seriesTitle}
              />
            </Field>

            <Field htmlFor="upload-source-type" label="Source type">
              <Select
                disabled={() => uploader.running()}
                id="upload-source-type"
                onChange={(event) => {
                  if (event.currentTarget instanceof HTMLSelectElement) {
                    const val = event.currentTarget.value;
                    if (Schema.is(SourceTypeChoiceSchema)(val)) {
                      form.send.SetSourceType({ sourceType: val });
                    }
                  }
                }}
                value={() => form.value().sourceType}
              >
                <option value="">Unspecified</option>
                <option value="tv_series">TV Series</option>
                <option value="movie">Movie</option>
              </Select>
            </Field>
          </div>

          <div class={twoColGridClass}>
            <Field htmlFor="upload-season" label="Season number">
              <Input
                disabled={() => uploader.running()}
                id="upload-season"
                min={1}
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetSeasonNumber({
                      seasonNumber: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="e.g. 1"
                type="number"
                value={() => form.value().seasonNumber}
              />
            </Field>

            <Field htmlFor="upload-episode" label="Episode number">
              <Input
                disabled={() => uploader.running()}
                id="upload-episode"
                min={1}
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetEpisodeNumber({
                      episodeNumber: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="e.g. 5"
                type="number"
                value={() => form.value().episodeNumber}
              />
            </Field>
          </div>

          <div class={twoColGridClass}>
            <Field htmlFor="upload-animator" label="Animator">
              <Input
                disabled={() => uploader.running()}
                id="upload-animator"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetAnimator({
                      animator: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="Key animator name (added as tag)"
                value={() => form.value().animator}
              />
            </Field>

            <Field htmlFor="upload-source" label="Source URL">
              <Input
                disabled={() => uploader.running()}
                id="upload-source"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetSource({ source: event.currentTarget.value });
                  }
                }}
                placeholder="https://..."
                type="url"
                value={() => form.value().source}
              />
            </Field>
          </div>

          <Field
            helper="Comma-separated tags (e.g. effects, fighting, yutaka_nakamura)."
            htmlFor="upload-tags"
            label="Tags"
          >
            <Input
              disabled={() => uploader.running()}
              id="upload-tags"
              onInput={(event) => {
                if (event.currentTarget instanceof HTMLInputElement) {
                  form.send.SetTags({ tags: event.currentTarget.value });
                }
              }}
              placeholder="effects, smears, impact_frames"
              value={() => form.value().tags}
            />
          </Field>

          <div class={footerRowClass}>
            <Show when={() => uploader.running()}>
              <div class={statusRowClass}>
                <Spinner size={16} />
                <span>{() => form.value().statusText || "Uploading..."}</span>
              </div>
            </Show>

            <Button
              disabled={() => uploader.running()}
              size="md"
              type="submit"
              variant="solid"
            >
              {() => (uploader.running() ? "Uploading..." : "Publish Post")}
            </Button>
          </div>
        </form>
      </section>
    );
  });
