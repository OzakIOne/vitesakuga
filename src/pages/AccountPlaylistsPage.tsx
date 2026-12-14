/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import {
  accountLikedRoute,
  accountPlaylistDetailRoute,
  type accountPlaylistsRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  createPlaylist,
  deletePlaylist,
  updatePlaylist,
} from "src/lib/api/playlists";
import { assetUrl } from "src/lib/assets/url";
import { asPlaylistId } from "src/lib/ids";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Badge, EmptyState } from "src/ui/feedback";
import { Field, Input, Textarea } from "src/ui/field";
import {
  IconBookmarkPlus,
  IconEye,
  IconEyeOff,
  IconFilm,
  IconPencil,
  IconThumbsUp,
  IconTrash2,
} from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: "6",
  paddingInline: "4",
  width: "full",
});

const headerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "4",
  justifyContent: "space-between",
});

const headingGroupClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-100",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const gridClass = css.class({
  display: "grid",
  gap: "4",
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  md: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const cardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const thumbLinkClass = css.class({
  display: "block",
  textDecoration: "none",
});

const thumbBoxClass = css.class({
  alignItems: "center",
  aspectRatio: "16 / 9",
  backgroundColor: "$tone-900",
  color: "$tone-400",
  display: "flex",
  justifyContent: "center",
  overflow: "hidden",
  position: "relative",
  width: "full",
  _dark: {
    backgroundColor: "$tone-950",
  },
});

const thumbImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const cardBodyClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: "2",
  padding: "3.5",
});

const cardTitleLinkClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  lineHeight: "snug",
  textDecoration: "none",
  _hover: {
    color: "$accent-600",
  },
  _dark: {
    color: "$tone-100",
    _hover: {
      color: "$accent-400",
    },
  },
});

const cardDescClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  lineHeight: "normal",
  overflow: "hidden",
  _dark: {
    color: "$tone-400",
  },
});

const metaRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  flexWrap: "wrap",
  fontSize: "xs",
  gap: "2",
  _dark: {
    color: "$tone-400",
  },
});

const cardActionsClass = css.class({
  alignItems: "center",
  borderTopColor: "$tone-200",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  display: "flex",
  gap: "2",
  justifyContent: "space-between",
  marginTop: "auto",
  paddingBlock: "2.5",
  paddingInline: "3.5",
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const actionGroupClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "1.5",
});

const manageLinkClass = css.class({
  alignItems: "center",
  color: "$accent-600",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: "1",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

const formClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "4",
});

const checkboxRowClass = css.class({
  alignItems: "center",
  color: "$tone-700",
  display: "flex",
  fontSize: "sm",
  gap: "2",
  _dark: {
    color: "$tone-300",
  },
});

const modalFooterClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "2",
  justifyContent: "flex-end",
});

const confirmCopyClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-300",
  },
});

const CreateFormSchema = Schema.Struct({
  description: Schema.String,
  isPublic: Schema.Boolean,
  title: Schema.String,
});

const DeleteConfirmSchema = Schema.NullOr(
  Schema.Struct({
    id: Schema.Number,
    title: Schema.String,
  }),
);

const DeleteInputSchema = Schema.Struct({
  id: Schema.Number,
  title: Schema.String,
});

const ToggleVisibilityInputSchema = Schema.Struct({
  isPublic: Schema.Boolean,
  playlistId: Schema.Number,
});

const createModalOpenMachine = valueMachine({
  events: {
    Close: {},
    Open: {},
  },
  initial: false,
  name: "account-playlists-create-modal",
  on: {
    Close: () => false,
    Open: () => true,
  },
  schema: Schema.Boolean,
});

const createFormMachine = valueMachine({
  events: {
    Reset: {},
    SetDescription: { value: Schema.String },
    SetPublic: { value: Schema.Boolean },
    SetTitle: { value: Schema.String },
  },
  initial: {
    description: "",
    isPublic: false,
    title: "",
  },
  name: "account-playlists-create",
  on: {
    Reset: () => ({ description: "", isPublic: false, title: "" }),
    SetDescription: (state, { value }) => ({ ...state, description: value }),
    SetPublic: (state, { value }) => ({ ...state, isPublic: value }),
    SetTitle: (state, { value }) => ({ ...state, title: value }),
  },
  schema: CreateFormSchema,
  task: {
    run: ({ value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const trimmedTitle = value.title.trim();
        const trimmedDescription = value.description.trim();
        if (trimmedTitle.length === 0) {
          toaster.push({
            kind: "error",
            title: "Playlist title is required",
          });
          return false;
        }
        const payload =
          trimmedDescription.length > 0
            ? {
                description: trimmedDescription,
                isPublic: value.isPublic,
                title: trimmedTitle,
              }
            : {
                isPublic: value.isPublic,
                title: trimmedTitle,
              };
        yield* createPlaylist(payload).pipe(
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: `Created playlist "${trimmedTitle}"`,
              });
            }),
          ),
          Effect.tap(() => router.invalidate),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Failed to create playlist",
              });
            }),
          ),
        );
        return true;
      }),
  },
});

const initialToggleTarget: number | null = null;

const toggleVisibilityMachine = valueMachine({
  events: {},
  initial: initialToggleTarget,
  name: "account-playlists-toggle-visibility",
  on: {},
  schema: Schema.NullOr(Schema.Number),
  task: {
    input: ToggleVisibilityInputSchema,
    run: ({ input }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        yield* updatePlaylist({
          isPublic: input.isPublic,
          playlistId: asPlaylistId(input.playlistId),
        }).pipe(
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: input.isPublic
                  ? "Playlist is now public"
                  : "Playlist is now private",
              });
            }),
          ),
          Effect.tap(() => router.invalidate),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Failed to update playlist visibility",
              });
            }),
          ),
        );
      }),
  },
});

const initialDeleteTarget: {
  readonly id: number;
  readonly title: string;
} | null = null;

const deleteConfirmMachine = valueMachine({
  events: {
    Cancel: {},
    Prompt: { id: Schema.Number, title: Schema.String },
  },
  initial: initialDeleteTarget,
  name: "account-playlists-delete-confirm",
  on: {
    Cancel: () => null,
    Prompt: (_state, { id, title }) => ({ id, title }),
  },
  schema: DeleteConfirmSchema,
});

const initialNull: null = null;

const deletePlaylistMachine = valueMachine({
  events: {},
  initial: initialNull,
  name: "account-playlists-delete",
  on: {},
  schema: Schema.Null,
  task: {
    input: DeleteInputSchema,
    run: ({ input }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        yield* deletePlaylist({
          playlistId: asPlaylistId(input.id),
        }).pipe(
          Effect.tap(() =>
            Effect.sync(() => {
              toaster.push({
                kind: "success",
                title: `Deleted playlist "${input.title}"`,
              });
            }),
          ),
          Effect.tap(() => router.invalidate),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Failed to delete playlist",
              });
            }),
          ),
        );
      }),
  },
});

const formatPostCount = (count: number): string =>
  `${count} ${count === 1 ? "post" : "posts"}`;

export default function AccountPlaylistsPage(
  match: Route.MatchHandle<typeof accountPlaylistsRoute>,
) {
  return Effect.gen(function* () {
    const createModal = yield* useMachine(createModalOpenMachine);
    const createForm = yield* useMachine(createFormMachine);
    const visibilityTask = yield* useMachine(toggleVisibilityMachine);
    const deleteConfirm = yield* useMachine(deleteConfirmMachine);
    const deleteTask = yield* useMachine(deletePlaylistMachine);

    const liked = () => match.data().liked;
    const playlists = () => match.data().playlists;

    const openCreateModal = (): void => {
      createForm.send.Reset();
      createModal.send.Open();
    };

    const handleCreateSubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      if (createForm.running()) {
        return;
      }
      createForm.run();
      createModal.send.Close();
    };

    const handleConfirmDelete = (): void => {
      const target = deleteConfirm.value();
      if (target === null || deleteTask.running()) {
        return;
      }
      deleteTask.run(target);
      deleteConfirm.send.Cancel();
    };

    return (
      <section class={pageClass}>
        <header class={headerRowClass}>
          <div class={headingGroupClass}>
            <h1 class={titleClass}>My Playlists</h1>
            <p class={subtitleClass}>
              Organize your liked posts and custom animation collections.
            </p>
          </div>
          <Button onClick={openCreateModal} size="sm" variant="solid">
            <IconBookmarkPlus size={16} />
            Create playlist
          </Button>
        </header>

        <div class={gridClass}>
          <article class={cardClass}>
            <Link class={thumbLinkClass} to={accountLikedRoute}>
              <div class={thumbBoxClass}>
                {Show({
                  children: () => (
                    <img
                      alt="Liked posts"
                      class={thumbImgClass}
                      loading="lazy"
                      src={() => {
                        const key = liked().playlist.thumbnail_key;
                        return key !== null ? assetUrl(key) : "";
                      }}
                    />
                  ),
                  fallback: <IconThumbsUp size={28} />,
                  when: () => liked().playlist.thumbnail_key !== null,
                })}
              </div>
            </Link>
            <div class={cardBodyClass}>
              <Link class={cardTitleLinkClass} to={accountLikedRoute}>
                Liked posts
              </Link>
              <p class={cardDescClass}>
                Posts you have liked across ViteSakuga.
              </p>
              <div class={metaRowClass}>
                <span>
                  {() => formatPostCount(liked().playlist.post_count)}
                </span>
                <Badge tone="neutral">Private</Badge>
              </div>
            </div>
            <div class={cardActionsClass}>
              <Link class={manageLinkClass} to={accountLikedRoute}>
                View liked posts
              </Link>
            </div>
          </article>

          {For({
            children: (playlist) => (
              <article class={cardClass}>
                <Link
                  class={thumbLinkClass}
                  params={{ playlistId: playlist.id }}
                  to={accountPlaylistDetailRoute}
                >
                  <div class={thumbBoxClass}>
                    {playlist.thumbnail_key !== null ? (
                      <img
                        alt={playlist.title}
                        class={thumbImgClass}
                        loading="lazy"
                        src={assetUrl(playlist.thumbnail_key)}
                      />
                    ) : (
                      <IconFilm size={28} />
                    )}
                  </div>
                </Link>

                <div class={cardBodyClass}>
                  <Link
                    class={cardTitleLinkClass}
                    params={{ playlistId: playlist.id }}
                    to={accountPlaylistDetailRoute}
                  >
                    {playlist.title}
                  </Link>
                  {playlist.description !== null &&
                    playlist.description.length > 0 && (
                      <p class={cardDescClass}>{playlist.description}</p>
                    )}
                  <div class={metaRowClass}>
                    <span>{formatPostCount(playlist.post_count)}</span>
                    <Badge tone={playlist.is_public ? "success" : "neutral"}>
                      {playlist.is_public ? "Public" : "Private"}
                    </Badge>
                  </div>
                </div>

                <div class={cardActionsClass}>
                  <Link
                    class={manageLinkClass}
                    params={{ playlistId: playlist.id }}
                    to={accountPlaylistDetailRoute}
                  >
                    <IconPencil size={14} />
                    Manage
                  </Link>
                  <div class={actionGroupClass}>
                    <IconButton
                      aria-label={
                        playlist.is_public
                          ? `Make ${playlist.title} private`
                          : `Make ${playlist.title} public`
                      }
                      disabled={visibilityTask.running}
                      onClick={() => {
                        visibilityTask.run({
                          isPublic: !playlist.is_public,
                          playlistId: playlist.id,
                        });
                      }}
                      size="xs"
                      title={
                        playlist.is_public ? "Make private" : "Make public"
                      }
                      variant="ghost"
                    >
                      {playlist.is_public ? (
                        <IconEyeOff size={15} />
                      ) : (
                        <IconEye size={15} />
                      )}
                    </IconButton>
                    <IconButton
                      aria-label={`Delete ${playlist.title}`}
                      disabled={deleteTask.running}
                      onClick={() => {
                        deleteConfirm.send.Prompt({
                          id: playlist.id,
                          title: playlist.title,
                        });
                      }}
                      size="xs"
                      title="Delete playlist"
                      variant="ghost"
                    >
                      <IconTrash2 size={15} />
                    </IconButton>
                  </div>
                </div>
              </article>
            ),
            each: playlists,
            key: (playlist) => playlist.id,
          })}
        </div>

        {Show({
          children: () => (
            <EmptyState
              action={
                <Button onClick={openCreateModal} size="sm" variant="solid">
                  Create your first playlist
                </Button>
              }
              description="Group favorite animation cuts into public or private collections."
              title="No custom playlists yet"
            />
          ),
          when: () => playlists().length === 0,
        })}

        <DialogModal
          onClose={() => {
            createModal.send.Close();
          }}
          open={createModal.value}
          title="Create playlist"
        >
          <form class={formClass} onSubmit={handleCreateSubmit}>
            <Field htmlFor="create-playlist-title" label="Title" required>
              <Input
                id="create-playlist-title"
                name="title"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    createForm.send.SetTitle({
                      value: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="e.g. Favorite fight scenes"
                required
                value={() => createForm.value().title}
              />
            </Field>

            <Field htmlFor="create-playlist-description" label="Description">
              <Textarea
                id="create-playlist-description"
                name="description"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLTextAreaElement) {
                    createForm.send.SetDescription({
                      value: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="Optional description for this playlist"
                rows={3}
                value={() => createForm.value().description}
              />
            </Field>

            <label class={checkboxRowClass}>
              <input
                checked={() => createForm.value().isPublic}
                onChange={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    createForm.send.SetPublic({
                      value: event.currentTarget.checked,
                    });
                  }
                }}
                type="checkbox"
              />
              <span>Make this playlist public</span>
            </label>

            <div class={modalFooterClass}>
              <Button
                onClick={() => {
                  createModal.send.Close();
                }}
                size="sm"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={() =>
                  createForm.running() ||
                  createForm.value().title.trim().length === 0
                }
                size="sm"
                type="submit"
                variant="solid"
              >
                {() => (createForm.running() ? "Creating..." : "Create")}
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => {
            deleteConfirm.send.Cancel();
          }}
          open={() => deleteConfirm.value() !== null}
          title="Delete playlist"
        >
          <p class={confirmCopyClass}>
            {() => {
              const target = deleteConfirm.value();
              return target !== null
                ? `Are you sure you want to delete "${target.title}"? This action cannot be undone.`
                : "";
            }}
          </p>
          <div class={modalFooterClass}>
            <Button
              onClick={() => {
                deleteConfirm.send.Cancel();
              }}
              size="sm"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={deleteTask.running}
              onClick={handleConfirmDelete}
              size="sm"
              variant="danger"
            >
              {() => (deleteTask.running() ? "Deleting..." : "Delete")}
            </Button>
          </div>
        </DialogModal>
      </section>
    );
  });
}
