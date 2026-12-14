/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { watch } from "sigil/signal";
import { ToasterService } from "src/app/toaster";
import {
  addPostToPlaylist,
  createPlaylist,
  fetchPlaylistsForPost,
  PlaylistsForPostResultSchema,
  removePostFromPlaylist,
} from "src/lib/api/playlists";
import { submitPostReport } from "src/lib/api/reports";
import { PlaylistId, PostId } from "src/lib/ids";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { EmptyState, Spinner } from "src/ui/feedback";
import { Input } from "src/ui/field";
import { DialogModal } from "src/ui/overlay";

const REPORT_REASON_OPTIONS = [
  { label: "Duplicate post", value: "duplicate" },
  { label: "Poor quality", value: "poor_quality" },
  { label: "Unrelated content", value: "unrelated" },
] as const;

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const playlistRowClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  cursor: "pointer",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
  paddingBlock: 2.5,
  paddingInline: 3,
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-50",
  },
  _dark: {
    borderColor: "$tone-800",
    _hover: {
      backgroundColor: "$tone-800/60",
    },
  },
});

const playlistLabelClass = css.class({
  alignItems: "center",
  display: "flex",
  flex: "1",
  gap: 2.5,
  fontSize: "sm",
  fontWeight: "medium",
});

const playlistMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const createRowClass = css.class({
  borderTopColor: "$tone-200",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  display: "flex",
  gap: 2,
  paddingTop: 3,
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const radioGroupClass = css.class({
  borderWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: 2,
  margin: 0,
  padding: 0,
});

const radioOptionClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  cursor: "pointer",
  display: "flex",
  fontSize: "sm",
  gap: 2.5,
  paddingBlock: 2,
  paddingInline: 3,
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-50",
  },
  _dark: {
    borderColor: "$tone-800",
    _hover: {
      backgroundColor: "$tone-800/60",
    },
  },
});

const actionsRowClass = css.class({
  display: "flex",
  gap: 2,
  justifyContent: "flex-end",
});

const loadingRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  gap: 2,
  justifyContent: "center",
  padding: 4,
  _dark: {
    color: "$tone-400",
  },
});

const toPlaylistId = (id: number) => Schema.decodeSync(PlaylistId)(id);
const toPostId = (id: number) => Schema.decodeSync(PostId)(id);

const PlaylistStateSchema = Schema.Struct({
  newTitle: Schema.String,
  playlists: PlaylistsForPostResultSchema,
});

const ToggleMembershipInputSchema = Schema.Struct({
  contains: Schema.Boolean,
  playlistId: Schema.Number,
  postId: Schema.Number,
});

const ReportFormSchema = Schema.Struct({
  reason: Schema.String,
});

const INITIAL_NULL_NUMBER: number | null = null;

export const usePostModals = () =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;

    const playlistPostId = yield* useMachine(
      valueMachine({
        events: {
          Close: {},
          Open: { postId: Schema.Number },
        },
        initial: INITIAL_NULL_NUMBER,
        name: "post-modals-playlist-target",
        on: {
          Close: () => null,
          Open: (_, { postId }) => postId,
        },
        schema: Schema.NullOr(Schema.Number),
      }),
    );

    const reportPostId = yield* useMachine(
      valueMachine({
        events: {
          Close: {},
          Open: { postId: Schema.Number },
        },
        initial: INITIAL_NULL_NUMBER,
        name: "post-modals-report-target",
        on: {
          Close: () => null,
          Open: (_, { postId }) => postId,
        },
        schema: Schema.NullOr(Schema.Number),
      }),
    );

    const playlistData = yield* useMachine(
      valueMachine({
        events: {
          SetNewTitle: { title: Schema.String },
          SetPlaylists: { playlists: PlaylistsForPostResultSchema },
        },
        initial: { newTitle: "", playlists: [] },
        name: "post-modals-playlist-data",
        on: {
          SetNewTitle: (state, { title }) => ({ ...state, newTitle: title }),
          SetPlaylists: (state, { playlists }) => ({ ...state, playlists }),
        },
        schema: PlaylistStateSchema,
        task: {
          input: Schema.Struct({ postId: Schema.Number }),
          run: ({ input }) =>
            fetchPlaylistsForPost({ postId: input.postId }).pipe(
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Could not load playlists",
                  });
                  return null;
                }),
              ),
            ),
        },
      }),
    );

    const togglePlaylist = yield* useMachine(
      valueMachine({
        events: {},
        initial: INITIAL_NULL_NUMBER,
        name: "post-modals-playlist-toggle",
        schema: Schema.NullOr(Schema.Number),
        task: {
          input: ToggleMembershipInputSchema,
          run: ({ input }) =>
            Effect.gen(function* () {
              if (input.contains) {
                yield* removePostFromPlaylist({
                  playlistId: toPlaylistId(input.playlistId),
                  postId: toPostId(input.postId),
                });
              } else {
                yield* addPostToPlaylist({
                  playlistId: toPlaylistId(input.playlistId),
                  postId: toPostId(input.postId),
                });
              }
              const playlists = yield* fetchPlaylistsForPost({
                postId: input.postId,
              });
              playlistData.send.SetPlaylists({ playlists });
              toaster.push({
                kind: "success",
                title: input.contains
                  ? "Removed from playlist"
                  : "Added to playlist",
              });
            }).pipe(
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Could not update playlist",
                  });
                }),
              ),
            ),
        },
      }),
    );

    const createNewPlaylist = yield* useMachine(
      valueMachine({
        events: {},
        initial: false,
        name: "post-modals-playlist-create",
        schema: Schema.Boolean,
        task: {
          input: Schema.Struct({
            postId: Schema.Number,
            title: Schema.String,
          }),
          run: ({ input }) =>
            createPlaylist({
              description: "",
              isPublic: false,
              title: input.title,
            }).pipe(
              Effect.flatMap((created) =>
                addPostToPlaylist({
                  playlistId: toPlaylistId(created.id),
                  postId: toPostId(input.postId),
                }),
              ),
              Effect.flatMap(() =>
                fetchPlaylistsForPost({ postId: input.postId }),
              ),
              Effect.tap((playlists) =>
                Effect.sync(() => {
                  playlistData.send.SetPlaylists({ playlists });
                  playlistData.send.SetNewTitle({ title: "" });
                  toaster.push({
                    kind: "success",
                    title: `Created "${input.title}" and added post`,
                  });
                }),
              ),
              Effect.catch((error) =>
                Effect.sync(() => {
                  toaster.push({
                    description: error.message,
                    kind: "error",
                    title: "Could not create playlist",
                  });
                }),
              ),
            ),
        },
      }),
    );

    const reportForm = yield* useMachine(
      valueMachine({
        events: {
          Reset: {},
          SetReason: { reason: Schema.String },
        },
        initial: { reason: "" },
        name: "post-modals-report-form",
        on: {
          Reset: () => ({ reason: "" }),
          SetReason: (_, { reason }) => ({ reason }),
        },
        schema: ReportFormSchema,
        task: {
          input: Schema.Struct({ postId: Schema.Number }),
          run: ({ input, value }) =>
            Effect.gen(function* () {
              const matched = REPORT_REASON_OPTIONS.find(
                (opt) => opt.value === value.reason,
              );
              if (matched === undefined) {
                toaster.push({
                  kind: "warning",
                  title: "Please select a reason for reporting",
                });
                return;
              }
              yield* submitPostReport({
                postId: toPostId(input.postId),
                reason: matched.value,
              }).pipe(
                Effect.tap(() =>
                  Effect.sync(() => {
                    toaster.push({
                      kind: "success",
                      title: "Report submitted",
                    });
                    reportForm.send.Reset();
                    reportPostId.send.Close();
                  }),
                ),
                Effect.catch((error) =>
                  Effect.sync(() => {
                    toaster.push({
                      description: error.message,
                      kind: "error",
                      title: "Could not submit report",
                    });
                  }),
                ),
              );
            }),
        },
      }),
    );

    watch(() => {
      const result = playlistData.result();
      if (result !== undefined && result !== null) {
        playlistData.send.SetPlaylists({ playlists: result });
        playlistData.reset();
      }
    });

    watch(() => {
      const targetId = playlistPostId.value();
      if (targetId !== null) {
        playlistData.run({ postId: targetId });
      }
    });

    const openPlaylistModal = (postId: number) => {
      playlistPostId.send.Open({ postId });
    };

    const openReportModal = (postId: number) => {
      reportForm.send.Reset();
      reportPostId.send.Open({ postId });
    };

    const view = (
      <>
        <DialogModal
          onClose={() => playlistPostId.send.Close()}
          open={() => playlistPostId.value() !== null}
          size="md"
          title="Add to playlist"
        >
          {Show({
            children: () => (
              <div class={loadingRowClass}>
                <Spinner size={18} />
                <span>Loading playlists...</span>
              </div>
            ),
            fallback: (
              <div class={listClass}>
                {Show({
                  children: () => (
                    <EmptyState
                      description="Create your first playlist below to save this post."
                      size="compact"
                      title="No playlists yet"
                      titleAs="p"
                    />
                  ),
                  fallback: For({
                    children: (playlist) => (
                      <label class={playlistRowClass}>
                        <span class={playlistLabelClass}>
                          <input
                            checked={playlist.contains_post}
                            disabled={togglePlaylist.running}
                            onChange={() => {
                              const postId = playlistPostId.value();
                              if (postId !== null) {
                                togglePlaylist.run({
                                  contains: playlist.contains_post,
                                  playlistId: playlist.id,
                                  postId,
                                });
                              }
                            }}
                            type="checkbox"
                          />
                          <span>{playlist.title}</span>
                        </span>
                        <span class={playlistMetaClass}>
                          {playlist.is_public ? "Public" : "Private"}
                        </span>
                      </label>
                    ),
                    each: () => playlistData.value().playlists,
                    key: (playlist) =>
                      `${playlist.id}-${playlist.contains_post ? "in" : "out"}`,
                  }),
                  when: () => playlistData.value().playlists.length === 0,
                })}
              </div>
            ),
            when: () =>
              playlistData.running() &&
              playlistData.value().playlists.length === 0,
          })}

          <form
            class={createRowClass}
            onSubmit={(event) => {
              event.preventDefault();
              const postId = playlistPostId.value();
              const title = playlistData.value().newTitle.trim();
              if (postId !== null && title.length > 0) {
                createNewPlaylist.run({ postId, title });
              }
            }}
          >
            <Input
              aria-label="New playlist title"
              onInput={(event) => {
                if (event.currentTarget instanceof HTMLInputElement) {
                  playlistData.send.SetNewTitle({
                    title: event.currentTarget.value,
                  });
                }
              }}
              placeholder="New playlist name..."
              value={() => playlistData.value().newTitle}
            />
            <Button
              disabled={() => playlistData.value().newTitle.trim().length === 0}
              loading={createNewPlaylist.running}
              size="sm"
              type="submit"
            >
              Create
            </Button>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => reportPostId.send.Close()}
          open={() => reportPostId.value() !== null}
          size="md"
          title="Report post"
        >
          <form
            class={listClass}
            onSubmit={(event) => {
              event.preventDefault();
              const postId = reportPostId.value();
              if (postId !== null) {
                reportForm.run({ postId });
              }
            }}
          >
            <fieldset class={radioGroupClass}>
              <legend class={playlistMetaClass}>Select a reason</legend>
              {REPORT_REASON_OPTIONS.map((option) => (
                <label class={radioOptionClass}>
                  <input
                    checked={() => reportForm.value().reason === option.value}
                    name="report-reason"
                    onChange={() =>
                      reportForm.send.SetReason({ reason: option.value })
                    }
                    type="radio"
                    value={option.value}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>

            <div class={actionsRowClass}>
              <Button
                onClick={() => reportPostId.send.Close()}
                size="sm"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={() => reportForm.value().reason.length === 0}
                loading={reportForm.running}
                size="sm"
                type="submit"
                variant="danger"
              >
                Submit report
              </Button>
            </div>
          </form>
        </DialogModal>
      </>
    );

    return {
      openPlaylistModal,
      openReportModal,
      view,
    };
  });
