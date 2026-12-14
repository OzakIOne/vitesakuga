/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import { watch } from "sigil/signal";
import {
  type accountPlaylistDetailRoute,
  accountPlaylistsRoute,
  postDetailRoute,
  userPlaylistDetailRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  bulkRemovePostsFromPlaylist,
  deletePlaylist,
  PlaylistDetailItemSchema,
  removePostFromPlaylist,
  reorderPlaylistPosts,
  updatePlaylist,
} from "src/lib/api/playlists";
import { assetUrl } from "src/lib/assets/url";
import { asPlaylistId, asPostId, type PostId } from "src/lib/ids";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Badge, EmptyState } from "src/ui/feedback";
import { Field, Input, Textarea } from "src/ui/field";
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronUp,
  IconFilm,
  IconGripVertical,
  IconTrash2,
} from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "5xl",
  paddingBlock: "6",
  paddingInline: "4",
  width: "full",
});

const topNavClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "4",
  justifyContent: "space-between",
});

const navLinkClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: "1",
  textDecoration: "none",
  _hover: {
    color: "$tone-900",
  },
  _dark: {
    color: "$tone-400",
    _hover: {
      color: "$tone-100",
    },
  },
});

const panelClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "4",
  padding: "5",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const sectionHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
  justifyContent: "space-between",
});

const headingClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-100",
  },
});

const subheadingClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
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

const actionsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
  justifyContent: "space-between",
});

const toolbarClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
});

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "2",
});

const rowClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  gap: "3",
  paddingBlock: "2.5",
  paddingInline: "3",
  transitionDuration: "fast",
  transitionProperty: "colors",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
  },
});

const rowDraggingClass = css.class({
  opacity: 0.5,
});

const rowDragOverClass = css.class({
  borderColor: "$accent-500",
  _dark: {
    borderColor: "$accent-400",
  },
});

const gripClass = css.class({
  color: "$tone-400",
  cursor: "grab",
  display: "inline-flex",
  flexShrink: "0",
});

const thumbClass = css.class({
  alignItems: "center",
  aspectRatio: "16 / 9",
  backgroundColor: "$tone-800",
  borderRadius: "sm",
  color: "$tone-400",
  display: "flex",
  flexShrink: "0",
  height: "12",
  justifyContent: "center",
  overflow: "hidden",
  width: "20",
});

const thumbImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const rowInfoClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: "0.5",
  minWidth: "0",
});

const rowTitleLinkClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "medium",
  overflow: "hidden",
  textDecoration: "none",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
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

const rowOrphanTitleClass = css.class({
  color: "$tone-500",
  fontSize: "sm",
  fontStyle: "italic",
  _dark: {
    color: "$tone-400",
  },
});

const rowMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const rowControlsClass = css.class({
  alignItems: "center",
  display: "flex",
  flexShrink: "0",
  gap: "1",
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

type PlaylistItem = typeof PlaylistDetailItemSchema.Type;
type PlaylistOrderState = typeof PlaylistOrderStateSchema.Type;

const MetadataFormSchema = Schema.Struct({
  description: Schema.String,
  isPublic: Schema.Boolean,
  title: Schema.String,
});

const PlaylistOrderStateSchema = Schema.Struct({
  draggedPostId: Schema.NullOr(Schema.Number),
  dragOverPostId: Schema.NullOr(Schema.Number),
  items: Schema.Array(PlaylistDetailItemSchema),
  selectedIds: Schema.Array(Schema.Number),
});

const toNonEmptyPostIds = (
  ids: ReadonlyArray<number>,
): readonly [PostId, ...Array<PostId>] | null => {
  const [first, ...rest] = ids;
  if (first === undefined) {
    return null;
  }
  return [asPostId(first), ...rest.map(asPostId)];
};

const moveItemByIndex = <T,>(
  items: ReadonlyArray<T>,
  fromIndex: number,
  toIndex: number,
): ReadonlyArray<T> => {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) {
    return items;
  }
  next.splice(toIndex, 0, moved);
  return next;
};

export default function ManagePlaylistPage(
  match: Route.MatchHandle<typeof accountPlaylistDetailRoute>,
) {
  return Effect.gen(function* () {
    const playlistId = match.params.playlistId;
    const initialPlaylist = match.data().playlist;

    const metadataMachine = valueMachine({
      events: {
        SetDescription: { value: Schema.String },
        SetPublic: { value: Schema.Boolean },
        SetTitle: { value: Schema.String },
        Sync: {
          description: Schema.String,
          isPublic: Schema.Boolean,
          title: Schema.String,
        },
      },
      initial: {
        description: initialPlaylist.description ?? "",
        isPublic: initialPlaylist.is_public,
        title: initialPlaylist.title,
      },
      name: `manage-playlist-meta-${playlistId}`,
      on: {
        SetDescription: (state, { value }) => ({
          ...state,
          description: value,
        }),
        SetPublic: (state, { value }) => ({ ...state, isPublic: value }),
        SetTitle: (state, { value }) => ({ ...state, title: value }),
        Sync: (_state, next) => next,
      },
      schema: MetadataFormSchema,
      task: {
        run: ({ value }) =>
          Effect.gen(function* () {
            const router = yield* Router;
            const toaster = yield* ToasterService;
            const trimmedTitle = value.title.trim();
            if (trimmedTitle.length === 0) {
              toaster.push({
                kind: "error",
                title: "Playlist title cannot be empty",
              });
              return;
            }
            yield* updatePlaylist({
              description: value.description.trim(),
              isPublic: value.isPublic,
              playlistId: asPlaylistId(playlistId),
              title: trimmedTitle,
            }).pipe(
              Effect.tap(() =>
                Effect.sync(() => {
                  toaster.push({
                    kind: "success",
                    title: "Playlist details saved",
                  });
                }),
              ),
              Effect.tap(() => router.invalidate),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Failed to save playlist",
                  });
                }),
              ),
            );
          }),
      },
    });

    const initialListState: PlaylistOrderState = {
      draggedPostId: null,
      dragOverPostId: null,
      items: match.data().data,
      selectedIds: [],
    };

    const listMachine = valueMachine({
      events: {
        ClearSelection: {},
        SetDragged: { postId: Schema.NullOr(Schema.Number) },
        SetDragOver: { postId: Schema.NullOr(Schema.Number) },
        SetItems: { items: Schema.Array(PlaylistDetailItemSchema) },
        ToggleSelect: { postId: Schema.Number },
        ToggleSelectAll: {},
      },
      initial: initialListState,
      name: `manage-playlist-items-${playlistId}`,
      on: {
        ClearSelection: (state) => ({ ...state, selectedIds: [] }),
        SetDragged: (state, { postId }) => ({
          ...state,
          draggedPostId: postId,
        }),
        SetDragOver: (state, { postId }) => ({
          ...state,
          dragOverPostId: postId,
        }),
        SetItems: (state, { items }) => {
          const validIds = new Set(items.map((item) => item.post_id));
          return {
            ...state,
            items,
            selectedIds: state.selectedIds.filter((id) => validIds.has(id)),
          };
        },
        ToggleSelect: (state, { postId }) => {
          const exists = state.selectedIds.includes(postId);
          return {
            ...state,
            selectedIds: exists
              ? state.selectedIds.filter((id) => id !== postId)
              : [...state.selectedIds, postId],
          };
        },
        ToggleSelectAll: (state) => {
          const allSelected =
            state.items.length > 0 &&
            state.selectedIds.length === state.items.length;
          return {
            ...state,
            selectedIds: allSelected
              ? []
              : state.items.map((item) => item.post_id),
          };
        },
      },
      schema: PlaylistOrderStateSchema,
    });

    const initialNull: null = null;

    const reorderMachine = valueMachine({
      events: {},
      initial: initialNull,
      name: `manage-playlist-reorder-${playlistId}`,
      on: {},
      schema: Schema.Null,
      task: {
        input: Schema.Array(Schema.Number),
        run: ({ input }) =>
          Effect.gen(function* () {
            const router = yield* Router;
            const toaster = yield* ToasterService;
            yield* reorderPlaylistPosts({
              items: input.map((postId, position) => ({
                position,
                postId: asPostId(postId),
              })),
              playlistId: asPlaylistId(playlistId),
            }).pipe(
              Effect.tap(() =>
                Effect.sync(() => {
                  toaster.push({
                    kind: "success",
                    title: "Playlist order updated",
                  });
                }),
              ),
              Effect.tap(() => router.invalidate),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Failed to reorder posts",
                  });
                }),
              ),
            );
          }),
      },
    });

    const removeOneMachine = valueMachine({
      events: {},
      initial: initialNull,
      name: `manage-playlist-remove-one-${playlistId}`,
      on: {},
      schema: Schema.Null,
      task: {
        input: Schema.Number,
        run: ({ input: postId }) =>
          Effect.gen(function* () {
            const router = yield* Router;
            const toaster = yield* ToasterService;
            yield* removePostFromPlaylist({
              playlistId: asPlaylistId(playlistId),
              postId: asPostId(postId),
            }).pipe(
              Effect.tap(() =>
                Effect.sync(() => {
                  toaster.push({
                    kind: "success",
                    title: "Post removed from playlist",
                  });
                }),
              ),
              Effect.tap(() => router.invalidate),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Failed to remove post",
                  });
                }),
              ),
            );
          }),
      },
    });

    const bulkRemoveMachine = valueMachine({
      events: {},
      initial: initialNull,
      name: `manage-playlist-bulk-remove-${playlistId}`,
      on: {},
      schema: Schema.Null,
      task: {
        input: Schema.Array(Schema.Number),
        run: ({ input }) =>
          Effect.gen(function* () {
            const postIds = toNonEmptyPostIds(input);
            if (postIds === null) {
              return;
            }
            const router = yield* Router;
            const toaster = yield* ToasterService;
            yield* bulkRemovePostsFromPlaylist({
              playlistId: asPlaylistId(playlistId),
              postIds,
            }).pipe(
              Effect.tap((result) =>
                Effect.sync(() => {
                  toaster.push({
                    kind: "success",
                    title: `Removed ${result.removed} ${result.removed === 1 ? "post" : "posts"}`,
                  });
                }),
              ),
              Effect.tap(() => router.invalidate),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Failed to remove selected posts",
                  });
                }),
              ),
            );
          }),
      },
    });

    const deleteModalMachine = valueMachine({
      events: {
        Close: {},
        Open: {},
      },
      initial: false,
      name: `manage-playlist-delete-modal-${playlistId}`,
      on: {
        Close: () => false,
        Open: () => true,
      },
      schema: Schema.Boolean,
    });

    const deleteActionMachine = valueMachine({
      events: {},
      initial: initialNull,
      name: `manage-playlist-delete-${playlistId}`,
      on: {},
      schema: Schema.Null,
      task: {
        run: () =>
          Effect.gen(function* () {
            const router = yield* Router;
            const toaster = yield* ToasterService;
            yield* deletePlaylist({
              playlistId: asPlaylistId(playlistId),
            }).pipe(
              Effect.tap(() =>
                Effect.sync(() => {
                  toaster.push({
                    kind: "success",
                    title: "Playlist deleted",
                  });
                }),
              ),
              Effect.tap(() => router.navigate(accountPlaylistsRoute)),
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

    const metadata = yield* useMachine(metadataMachine);
    const list = yield* useMachine(listMachine);
    const reorderTask = yield* useMachine(reorderMachine);
    const removeOneTask = yield* useMachine(removeOneMachine);
    const bulkRemoveTask = yield* useMachine(bulkRemoveMachine);
    const deleteModal = yield* useMachine(deleteModalMachine);
    const deleteTask = yield* useMachine(deleteActionMachine);

    watch(() => {
      const nextData = match.data();
      list.send.SetItems({ items: nextData.data });
      metadata.send.Sync({
        description: nextData.playlist.description ?? "",
        isPublic: nextData.playlist.is_public,
        title: nextData.playlist.title,
      });
    });

    const playlist = () => match.data().playlist;
    const items = () => list.value().items;
    const selectedIds = () => list.value().selectedIds;

    const commitReorder = (nextItems: ReadonlyArray<PlaylistItem>): void => {
      list.send.SetItems({ items: nextItems });
      reorderTask.run(nextItems.map((item) => item.post_id));
    };

    const moveItem = (fromIndex: number, toIndex: number): void => {
      const current = items();
      const next = moveItemByIndex(current, fromIndex, toIndex);
      if (next === current) {
        return;
      }
      commitReorder(next);
    };

    const handleDropOnPost = (targetPostId: number): void => {
      const draggedPostId = list.value().draggedPostId;
      list.send.SetDragged({ postId: null });
      list.send.SetDragOver({ postId: null });
      if (draggedPostId === null || draggedPostId === targetPostId) {
        return;
      }
      const current = items();
      const fromIndex = current.findIndex(
        (item) => item.post_id === draggedPostId,
      );
      const toIndex = current.findIndex(
        (item) => item.post_id === targetPostId,
      );
      if (fromIndex < 0 || toIndex < 0) {
        return;
      }
      commitReorder(moveItemByIndex(current, fromIndex, toIndex));
    };

    const handleMetadataSubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      if (metadata.running()) {
        return;
      }
      metadata.run();
    };

    const handleBulkRemove = (): void => {
      const ids = selectedIds();
      if (ids.length === 0 || bulkRemoveTask.running()) {
        return;
      }
      bulkRemoveTask.run(ids);
      list.send.ClearSelection();
    };

    return (
      <section class={pageClass}>
        <nav aria-label="Playlist navigation" class={topNavClass}>
          <Link class={navLinkClass} to={accountPlaylistsRoute}>
            <IconChevronLeft size={16} />
            Back to My Playlists
          </Link>
          {Show({
            children: () => (
              <Link
                class={navLinkClass}
                params={() => ({
                  id: playlist().user_id,
                  playlistId: playlist().id,
                })}
                to={userPlaylistDetailRoute}
              >
                View public page
              </Link>
            ),
            when: () => playlist().is_public,
          })}
        </nav>

        <div class={panelClass}>
          <div class={sectionHeaderClass}>
            <h1 class={headingClass}>Manage Playlist</h1>
            <Badge tone={playlist().is_public ? "success" : "neutral"}>
              {() => (playlist().is_public ? "Public" : "Private")}
            </Badge>
          </div>

          <form class={formClass} onSubmit={handleMetadataSubmit}>
            <Field htmlFor="playlist-title" label="Title" required>
              <Input
                id="playlist-title"
                name="title"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    metadata.send.SetTitle({
                      value: event.currentTarget.value,
                    });
                  }
                }}
                required
                value={() => metadata.value().title}
              />
            </Field>

            <Field htmlFor="playlist-description" label="Description">
              <Textarea
                id="playlist-description"
                name="description"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLTextAreaElement) {
                    metadata.send.SetDescription({
                      value: event.currentTarget.value,
                    });
                  }
                }}
                rows={3}
                value={() => metadata.value().description}
              />
            </Field>

            <label class={checkboxRowClass}>
              <input
                checked={() => metadata.value().isPublic}
                onChange={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    metadata.send.SetPublic({
                      value: event.currentTarget.checked,
                    });
                  }
                }}
                type="checkbox"
              />
              <span>
                Public playlist (visible on your profile and Playlists)
              </span>
            </label>

            <div class={actionsRowClass}>
              <Button
                disabled={() =>
                  metadata.running() ||
                  metadata.value().title.trim().length === 0
                }
                size="sm"
                type="submit"
                variant="solid"
              >
                {() => (metadata.running() ? "Saving..." : "Save changes")}
              </Button>
              <Button
                disabled={deleteTask.running}
                onClick={() => {
                  deleteModal.send.Open();
                }}
                size="sm"
                variant="danger"
              >
                <IconTrash2 size={14} />
                Delete playlist
              </Button>
            </div>
          </form>
        </div>

        <div class={panelClass}>
          <div class={sectionHeaderClass}>
            <h2 class={subheadingClass}>{() => `Posts (${items().length})`}</h2>
            {Show({
              children: () => (
                <div class={toolbarClass}>
                  <Button
                    onClick={() => {
                      list.send.ToggleSelectAll();
                    }}
                    size="xs"
                    variant="outline"
                  >
                    {() =>
                      selectedIds().length === items().length
                        ? "Clear selection"
                        : "Select all"
                    }
                  </Button>
                  {Show({
                    children: () => (
                      <Button
                        disabled={bulkRemoveTask.running}
                        onClick={handleBulkRemove}
                        size="xs"
                        variant="danger"
                      >
                        <IconTrash2 size={13} />
                        {() =>
                          bulkRemoveTask.running()
                            ? "Removing..."
                            : `Remove selected (${selectedIds().length})`
                        }
                      </Button>
                    ),
                    when: () => selectedIds().length > 0,
                  })}
                </div>
              ),
              when: () => items().length > 0,
            })}
          </div>

          {Show({
            children: () => (
              <div class={listClass}>
                {For({
                  children: (item, index) => {
                    const isOrphan = "orphan" in item;
                    const isSelected = () =>
                      selectedIds().includes(item.post_id);
                    const isDragging = () =>
                      list.value().draggedPostId === item.post_id;
                    const isDragOver = () =>
                      list.value().dragOverPostId === item.post_id &&
                      list.value().draggedPostId !== item.post_id;

                    return (
                      <div
                        class={[
                          rowClass,
                          () => isDragging() && rowDraggingClass,
                          () => isDragOver() && rowDragOverClass,
                        ]}
                        draggable={true}
                        onDragEnd={() => {
                          list.send.SetDragged({ postId: null });
                          list.send.SetDragOver({ postId: null });
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          if (list.value().dragOverPostId !== item.post_id) {
                            list.send.SetDragOver({ postId: item.post_id });
                          }
                        }}
                        onDragStart={(event) => {
                          if (event.dataTransfer !== null) {
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData(
                              "text/plain",
                              String(item.post_id),
                            );
                          }
                          list.send.SetDragged({ postId: item.post_id });
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          handleDropOnPost(item.post_id);
                        }}
                      >
                        <span
                          aria-hidden="true"
                          class={gripClass}
                          title="Drag to reorder"
                        >
                          <IconGripVertical size={16} />
                        </span>

                        <input
                          aria-label={`Select post ${item.post_id}`}
                          checked={isSelected}
                          onChange={() => {
                            list.send.ToggleSelect({ postId: item.post_id });
                          }}
                          type="checkbox"
                        />

                        <div class={thumbClass}>
                          {!isOrphan && item.thumbnail_key !== null ? (
                            <img
                              alt={item.title ?? `Post #${item.post_id}`}
                              class={thumbImgClass}
                              loading="lazy"
                              src={assetUrl(item.thumbnail_key)}
                            />
                          ) : (
                            <IconFilm size={18} />
                          )}
                        </div>

                        <div class={rowInfoClass}>
                          {isOrphan ? (
                            <span class={rowOrphanTitleClass}>
                              Deleted post (#{item.post_id})
                            </span>
                          ) : (
                            <Link
                              class={rowTitleLinkClass}
                              params={{ postId: item.post_id }}
                              to={postDetailRoute}
                            >
                              {item.title ?? `Post #${item.post_id}`}
                            </Link>
                          )}
                          <span class={rowMetaClass}>
                            {() => {
                              const pos = index() + 1;
                              if (isOrphan) {
                                return `#${pos} · No longer available`;
                              }
                              return item.user_name !== null
                                ? `#${pos} · by ${item.user_name}`
                                : `#${pos}`;
                            }}
                          </span>
                        </div>

                        <div class={rowControlsClass}>
                          <IconButton
                            aria-label={`Move post ${item.post_id} up`}
                            disabled={() =>
                              reorderTask.running() || index() <= 0
                            }
                            onClick={() => {
                              const currentIndex = index();
                              moveItem(currentIndex, currentIndex - 1);
                            }}
                            size="xs"
                            title="Move up"
                            variant="ghost"
                          >
                            <IconChevronUp size={15} />
                          </IconButton>
                          <IconButton
                            aria-label={`Move post ${item.post_id} down`}
                            disabled={() =>
                              reorderTask.running() ||
                              index() >= items().length - 1
                            }
                            onClick={() => {
                              const currentIndex = index();
                              moveItem(currentIndex, currentIndex + 1);
                            }}
                            size="xs"
                            title="Move down"
                            variant="ghost"
                          >
                            <IconChevronDown size={15} />
                          </IconButton>
                          <IconButton
                            aria-label={`Remove post ${item.post_id}`}
                            disabled={removeOneTask.running}
                            onClick={() => {
                              removeOneTask.run(item.post_id);
                            }}
                            size="xs"
                            title="Remove from playlist"
                            variant="ghost"
                          >
                            <IconTrash2 size={15} />
                          </IconButton>
                        </div>
                      </div>
                    );
                  },
                  each: items,
                  key: (item) => item.post_id,
                })}
              </div>
            ),
            fallback: (
              <EmptyState
                description="Add posts from any post detail page to populate this playlist."
                title="This playlist is empty"
              />
            ),
            when: () => items().length > 0,
          })}
        </div>

        <DialogModal
          onClose={() => {
            deleteModal.send.Close();
          }}
          open={deleteModal.value}
          title="Delete playlist"
        >
          <p class={confirmCopyClass}>
            {() =>
              `Are you sure you want to delete "${playlist().title}"? This action cannot be undone.`
            }
          </p>
          <div class={modalFooterClass}>
            <Button
              onClick={() => {
                deleteModal.send.Close();
              }}
              size="sm"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={deleteTask.running}
              onClick={() => {
                deleteModal.send.Close();
                deleteTask.run();
              }}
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
