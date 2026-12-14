/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { element } from "sigil/host";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { watch } from "sigil/signal";
import {
  postDetailRoute,
  postsTagRoute,
  seriesRoute,
  userRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  addComment,
  CommentsListSchema,
  deleteComment,
  fetchComments,
  updateComment,
} from "src/lib/api/comments";
import { key } from "src/lib/api/keys";
import {
  addPostToPlaylist,
  createPlaylist,
  fetchPlaylistsForPost,
  PlaylistsForPostResultSchema,
  removePostFromPlaylist,
} from "src/lib/api/playlists";
import {
  fetchPostEdits,
  PostEditsResultSchema,
  proposeEdit,
} from "src/lib/api/post-edits";
import { updatePost } from "src/lib/api/posts";
import { submitPostReport } from "src/lib/api/reports";
import {
  fetchPostVotes,
  PostVotesSummarySchema,
  removePostVote,
  setPostVote,
} from "src/lib/api/votes";
import { assetUrl } from "src/lib/assets/url";
import {
  hasPermission,
  hasPermissionOnOwned,
} from "src/lib/auth/capabilities";
import {
  type PostReportReason,
  postReportReasonSchema,
  postSourceSchema,
  postVoteSchema,
  REPORT_REASON_LABELS,
} from "src/lib/db/schema/sakuga.utils";
import { asPlaylistId, asPostId } from "src/lib/ids";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Badge, EmptyState, Spinner } from "src/ui/feedback";
import { Field, Input, Select, Textarea } from "src/ui/field";
import {
  IconBookmarkPlus,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconMessageSquare,
  IconPencil,
  IconThumbsDown,
  IconThumbsUp,
  IconTrash2,
  IconTriangleAlert,
  IconUser,
  IconX,
} from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";

if ("window" in globalThis) {
  void import("media-chrome");
}

type CommentItem = Schema.Schema.Type<typeof CommentsListSchema>[number];
type PlaylistOption = Schema.Schema.Type<
  typeof PlaylistsForPostResultSchema
>[number];
type EditHistoryItem = Schema.Schema.Type<typeof PostEditsResultSchema>[number];
type VotesSummary = Schema.Schema.Type<typeof PostVotesSummarySchema>;

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginInline: "auto",
  maxWidth: "6xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "100%",
});

const mediaCardClass = css.class({
  backgroundColor: "$black",
  borderColor: "$tone-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  overflow: "hidden",
  width: "100%",
  _dark: {
    borderColor: "$tone-800",
  },
});

const mediaControllerClass = css.class({
  display: "block",
  maxHeight: "75vh",
  width: "100%",
});

const videoElClass = css.class({
  display: "block",
  maxHeight: "75vh",
  width: "100%",
});

const galleryGridClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
});

const galleryButtonClass = css.class({
  backgroundColor: "$tone-950",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  cursor: "pointer",
  overflow: "hidden",
  padding: 0,
  _dark: {
    borderColor: "$tone-800",
  },
});

const galleryImgClass = css.class({
  aspectRatio: "16 / 9",
  display: "block",
  objectFit: "cover",
  width: "100%",
});

const lightboxDialogClass = css.class({
  backgroundColor: "$tone-950",
  borderColor: "$tone-800",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$white",
  margin: "auto",
  maxWidth: "5xl",
  padding: 4,
  width: "100%",
});

const lightboxHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "space-between",
  marginBottom: 3,
});

const lightboxImageWrapClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 3,
  justifyContent: "center",
});

const lightboxImgClass = css.class({
  maxHeight: "75vh",
  maxWidth: "100%",
  objectFit: "contain",
});

const headerRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 4,
  justifyContent: "space-between",
});

const titleColClass = css.class({
  display: "flex",
  flex: "1 1 0%",
  flexDirection: "column",
  gap: 2,
  minWidth: "240px",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "1.25",
  _dark: {
    color: "$tone-50",
  },
});

const actionsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const panelClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 4,
  padding: 5,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const metaGridClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const metaItemClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 0.5,
});

const metaLabelClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  fontWeight: "medium",
  _dark: {
    color: "$tone-400",
  },
});

const metaValueClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  _dark: {
    color: "$tone-100",
  },
});

const accentLinkClass = css.class({
  color: "$accent-600",
  fontSize: "sm",
  fontWeight: "medium",
  textDecoration: "none",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

const descriptionClass = css.class({
  color: "$tone-700",
  fontSize: "sm",
  lineHeight: "1.6",
  whiteSpace: "pre-wrap",
  _dark: {
    color: "$tone-300",
  },
});

const tagsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const tagLinkClass = css.class({
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-700",
  fontSize: "xs",
  fontWeight: "medium",
  paddingBlock: 1,
  paddingInline: 2.5,
  textDecoration: "none",
  _dark: {
    backgroundColor: "$tone-800",
    color: "$tone-200",
  },
  _hover: {
    backgroundColor: "$accent-100",
    color: "$accent-700",
  },
});

const sectionTitleClass = css.class({
  alignItems: "center",
  color: "$tone-900",
  display: "flex",
  fontSize: "lg",
  fontWeight: "semibold",
  gap: 2,
  _dark: {
    color: "$tone-100",
  },
});

const listStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const subCardClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  padding: 3.5,
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
  },
});

const rowBetweenClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
  justifyContent: "space-between",
});

const formStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const formTwoColClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
});

const makeOperationKey = (prefix: string): string =>
  `${prefix}-${crypto.randomUUID()}`;

const parseOptionalInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
};

const formatDate = (iso: string): string => {
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleDateString();
};

const INITIAL_VOTES_SUMMARY: VotesSummary = {
  dislikes: 0,
  likes: 0,
  userVote: null,
};

const votesMachine = valueMachine({
  events: {
    Set: { summary: PostVotesSummarySchema },
  },
  initial: INITIAL_VOTES_SUMMARY,
  name: "post-detail-votes",
  on: {
    Set: (_, { summary }) => summary,
  },
  schema: PostVotesSummarySchema,
  task: {
    input: Schema.Union([
      Schema.Struct({
        action: Schema.Literal("load"),
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("set"),
        postId: Schema.Number,
        vote: postVoteSchema,
      }),
      Schema.Struct({
        action: Schema.Literal("remove"),
        postId: Schema.Number,
      }),
    ]),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const effect =
          input.action === "load"
            ? fetchPostVotes({ postId: input.postId })
            : input.action === "set"
              ? setPostVote({
                  postId: asPostId(input.postId),
                  vote: input.vote,
                })
              : removePostVote({ postId: asPostId(input.postId) });
        return yield* effect.pipe(
          Effect.catch((error) =>
            Effect.sync(() => {
              if (input.action !== "load") {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Could not update vote",
                });
              }
              return null;
            }),
          ),
        );
      }),
  },
});

const INITIAL_COMMENTS: ReadonlyArray<CommentItem> = [];

const commentsMachine = valueMachine({
  events: {
    SetComments: { comments: CommentsListSchema },
  },
  initial: INITIAL_COMMENTS,
  name: "post-detail-comments",
  on: {
    SetComments: (_, { comments }) => comments,
  },
  schema: CommentsListSchema,
  task: {
    input: Schema.Union([
      Schema.Struct({
        action: Schema.Literal("load"),
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("add"),
        content: Schema.String,
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("update"),
        commentId: Schema.Number,
        content: Schema.String,
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("delete"),
        commentId: Schema.Number,
        postId: Schema.Number,
      }),
    ]),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        if (input.action === "load") {
          return yield* fetchComments({ postId: input.postId }).pipe(
            Effect.catch(() => Effect.succeed(null)),
          );
        }
        const mutation =
          input.action === "add"
            ? addComment({
                content: input.content,
                postId: asPostId(input.postId),
              }).pipe(Effect.as(true))
            : input.action === "update"
              ? updateComment({
                  commentId: input.commentId,
                  content: input.content,
                }).pipe(Effect.as(true))
              : deleteComment({ commentId: input.commentId }).pipe(
                  Effect.as(true),
                );

        const ok = yield* mutation.pipe(
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Comment action failed",
              });
              return false;
            }),
          ),
        );
        if (!ok) {
          return null;
        }
        yield* reactivity.invalidate([key("comments", input.postId)]);
        return yield* fetchComments({ postId: input.postId }).pipe(
          Effect.catch(() => Effect.succeed(null)),
        );
      }),
  },
});

type CommentDraftState = {
  readonly draft: string;
  readonly editingId: number | null;
  readonly editingText: string;
};

const INITIAL_COMMENT_DRAFT: CommentDraftState = {
  draft: "",
  editingId: null,
  editingText: "",
};

const commentDraftMachine = valueMachine({
  events: {
    CancelEdit: {},
    SetDraft: { text: Schema.String },
    SetEditText: { text: Schema.String },
    StartEdit: { commentId: Schema.Number, text: Schema.String },
  },
  initial: INITIAL_COMMENT_DRAFT,
  name: "post-detail-comment-draft",
  on: {
    CancelEdit: (state) => ({ ...state, editingId: null, editingText: "" }),
    SetDraft: (state, { text }) => ({ ...state, draft: text }),
    SetEditText: (state, { text }) => ({ ...state, editingText: text }),
    StartEdit: (state, { commentId, text }) => ({
      ...state,
      editingId: commentId,
      editingText: text,
    }),
  },
  schema: Schema.Struct({
    draft: Schema.String,
    editingId: Schema.NullOr(Schema.Number),
    editingText: Schema.String,
  }),
});

const INITIAL_EDIT_HISTORY: ReadonlyArray<EditHistoryItem> = [];

const editHistoryMachine = valueMachine({
  events: {
    SetEdits: { edits: PostEditsResultSchema },
  },
  initial: INITIAL_EDIT_HISTORY,
  name: "post-detail-edits",
  on: {
    SetEdits: (_, { edits }) => edits,
  },
  schema: PostEditsResultSchema,
  task: {
    input: Schema.Struct({ postId: Schema.Number }),
    run: ({ input }) =>
      fetchPostEdits({ postId: asPostId(input.postId) }).pipe(
        Effect.catch(() => Effect.succeed(null)),
      ),
  },
});

const EditFormStateSchema = Schema.Struct({
  animeTitle: Schema.String,
  chapterNumber: Schema.String,
  description: Schema.String,
  episodeNumber: Schema.String,
  mode: Schema.Literals(["direct", "suggest"]),
  open: Schema.Boolean,
  seasonNumber: Schema.String,
  source: Schema.String,
  sourceType: Schema.Union([postSourceSchema, Schema.Literal("")]),
  tagsText: Schema.String,
  title: Schema.String,
  volumeNumber: Schema.String,
});

type EditFormState = Schema.Schema.Type<typeof EditFormStateSchema>;

const INITIAL_EDIT_FORM: EditFormState = {
  animeTitle: "",
  chapterNumber: "",
  description: "",
  episodeNumber: "",
  mode: "direct",
  open: false,
  seasonNumber: "",
  source: "",
  sourceType: "",
  tagsText: "",
  title: "",
  volumeNumber: "",
};

const editPostMachine = valueMachine({
  events: {
    Close: {},
    Open: {
      animeTitle: Schema.String,
      chapterNumber: Schema.String,
      description: Schema.String,
      episodeNumber: Schema.String,
      mode: Schema.Literals(["direct", "suggest"]),
      seasonNumber: Schema.String,
      source: Schema.String,
      sourceType: Schema.Union([postSourceSchema, Schema.Literal("")]),
      tagsText: Schema.String,
      title: Schema.String,
      volumeNumber: Schema.String,
    },
    Patch: {
      animeTitle: Schema.optional(Schema.String),
      chapterNumber: Schema.optional(Schema.String),
      description: Schema.optional(Schema.String),
      episodeNumber: Schema.optional(Schema.String),
      seasonNumber: Schema.optional(Schema.String),
      source: Schema.optional(Schema.String),
      sourceType: Schema.optional(
        Schema.Union([postSourceSchema, Schema.Literal("")]),
      ),
      tagsText: Schema.optional(Schema.String),
      title: Schema.optional(Schema.String),
      volumeNumber: Schema.optional(Schema.String),
    },
  },
  initial: INITIAL_EDIT_FORM,
  name: "post-detail-edit-modal",
  on: {
    Close: (state) => ({ ...state, open: false }),
    Open: (_, payload) => ({ ...payload, open: true }),
    Patch: (state, patch) => ({
      ...state,
      animeTitle: patch.animeTitle ?? state.animeTitle,
      chapterNumber: patch.chapterNumber ?? state.chapterNumber,
      description: patch.description ?? state.description,
      episodeNumber: patch.episodeNumber ?? state.episodeNumber,
      seasonNumber: patch.seasonNumber ?? state.seasonNumber,
      source: patch.source ?? state.source,
      sourceType: patch.sourceType ?? state.sourceType,
      tagsText: patch.tagsText ?? state.tagsText,
      title: patch.title ?? state.title,
      volumeNumber: patch.volumeNumber ?? state.volumeNumber,
    }),
  },
  schema: EditFormStateSchema,
  task: {
    input: Schema.Struct({
      expectedVersion: Schema.Number,
      postId: Schema.Number,
    }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        const animeTitle =
          value.animeTitle.trim().length > 0 ? value.animeTitle.trim() : null;
        const source = value.source.trim();
        const sourceType = value.sourceType === "" ? null : value.sourceType;
        const seasonNumber = parseOptionalInt(value.seasonNumber);
        const episodeNumber = parseOptionalInt(value.episodeNumber);
        const volumeNumber = parseOptionalInt(value.volumeNumber);
        const chapterNumber = parseOptionalInt(value.chapterNumber);

        if (value.mode === "direct") {
          const tags = value.tagsText
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t.length > 0)
            .map((name) => ({ name }));

          const ok = yield* updatePost({
            animeTitle,
            chapterNumber,
            description: value.description.trim(),
            episodeNumber,
            expectedVersion: input.expectedVersion,
            operationKey: makeOperationKey("edit"),
            postId: asPostId(input.postId),
            seasonNumber,
            source,
            sourceType,
            tags,
            title: value.title.trim(),
            volumeNumber,
          }).pipe(
            Effect.as(true),
            Effect.catch((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Could not update post",
                });
                return false;
              }),
            ),
          );
          if (ok) {
            yield* reactivity.invalidate([
              key("post", input.postId),
              key("posts"),
            ]);
            toaster.push({ kind: "success", title: "Post updated" });
          }
          return ok;
        }

        const ok = yield* proposeEdit({
          operationKey: makeOperationKey("suggest"),
          payload: {
            animeTitle,
            chapterNumber,
            description: value.description.trim(),
            episodeNumber,
            seasonNumber,
            source: source.length > 0 ? source : null,
            title: value.title.trim(),
            volumeNumber,
          },
          postId: asPostId(input.postId),
        }).pipe(
          Effect.as(true),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Could not submit edit suggestion",
              });
              return false;
            }),
          ),
        );
        if (ok) {
          yield* reactivity.invalidate([key("postEdits", input.postId)]);
          toaster.push({
            kind: "success",
            title: "Edit suggestion submitted",
          });
        }
        return ok;
      }),
  },
});

type PlaylistModalState = {
  readonly newTitle: string;
  readonly open: boolean;
  readonly playlists: ReadonlyArray<PlaylistOption>;
};

const INITIAL_PLAYLIST_MODAL: PlaylistModalState = {
  newTitle: "",
  open: false,
  playlists: [],
};

const playlistModalMachine = valueMachine({
  events: {
    Close: {},
    Open: {},
    SetNewTitle: { title: Schema.String },
    SetPlaylists: { playlists: PlaylistsForPostResultSchema },
  },
  initial: INITIAL_PLAYLIST_MODAL,
  name: "post-detail-playlist-modal",
  on: {
    Close: (state) => ({ ...state, open: false }),
    Open: (state) => ({ ...state, open: true }),
    SetNewTitle: (state, { title }) => ({ ...state, newTitle: title }),
    SetPlaylists: (state, { playlists }) => ({ ...state, playlists }),
  },
  schema: Schema.Struct({
    newTitle: Schema.String,
    open: Schema.Boolean,
    playlists: PlaylistsForPostResultSchema,
  }),
  task: {
    input: Schema.Union([
      Schema.Struct({
        action: Schema.Literal("load"),
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("toggle"),
        containsPost: Schema.Boolean,
        playlistId: Schema.Number,
        postId: Schema.Number,
      }),
      Schema.Struct({
        action: Schema.Literal("create"),
        postId: Schema.Number,
        title: Schema.String,
      }),
    ]),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        if (input.action === "load") {
          return yield* fetchPlaylistsForPost({ postId: input.postId }).pipe(
            Effect.catch(() => Effect.succeed(null)),
          );
        }

        if (input.action === "toggle") {
          const effect = input.containsPost
            ? removePostFromPlaylist({
                playlistId: asPlaylistId(input.playlistId),
                postId: asPostId(input.postId),
              }).pipe(Effect.as(true))
            : addPostToPlaylist({
                playlistId: asPlaylistId(input.playlistId),
                postId: asPostId(input.postId),
              }).pipe(Effect.as(true));
          const ok = yield* effect.pipe(
            Effect.catch((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Playlist update failed",
                });
                return false;
              }),
            ),
          );
          if (!ok) {
            return null;
          }
          toaster.push({
            kind: "success",
            title: input.containsPost
              ? "Removed from playlist"
              : "Added to playlist",
          });
          return yield* fetchPlaylistsForPost({ postId: input.postId }).pipe(
            Effect.catch(() => Effect.succeed(null)),
          );
        }

        const created = yield* createPlaylist({
          isPublic: false,
          title: input.title,
        }).pipe(
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Could not create playlist",
              });
              return null;
            }),
          ),
        );
        if (created === null) {
          return null;
        }
        yield* addPostToPlaylist({
          playlistId: asPlaylistId(created.id),
          postId: asPostId(input.postId),
        }).pipe(Effect.catch(() => Effect.void));
        toaster.push({
          kind: "success",
          title: `Created "${created.title}" and added post`,
        });
        return yield* fetchPlaylistsForPost({ postId: input.postId }).pipe(
          Effect.catch(() => Effect.succeed(null)),
        );
      }),
  },
});

type ReportModalState = {
  readonly open: boolean;
  readonly reason: PostReportReason;
};

const INITIAL_REPORT_MODAL: ReportModalState = {
  open: false,
  reason: "duplicate",
};

const reportModalMachine = valueMachine({
  events: {
    Close: {},
    Open: {},
    SetReason: { reason: postReportReasonSchema },
  },
  initial: INITIAL_REPORT_MODAL,
  name: "post-detail-report-modal",
  on: {
    Close: (state) => ({ ...state, open: false }),
    Open: (state) => ({ ...state, open: true }),
    SetReason: (state, { reason }) => ({ ...state, reason }),
  },
  schema: Schema.Struct({
    open: Schema.Boolean,
    reason: postReportReasonSchema,
  }),
  task: {
    input: Schema.Struct({ postId: Schema.Number }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const ok = yield* submitPostReport({
          postId: asPostId(input.postId),
          reason: value.reason,
        }).pipe(
          Effect.as(true),
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title: "Could not submit report",
              });
              return false;
            }),
          ),
        );
        if (ok) {
          toaster.push({
            kind: "success",
            title: "Report submitted for review",
          });
        }
        return ok;
      }),
  },
});

const INITIAL_LIGHTBOX: number | null = null;

const lightboxMachine = valueMachine({
  events: {
    Close: {},
    Open: { index: Schema.Number },
  },
  initial: INITIAL_LIGHTBOX,
  name: "post-detail-lightbox",
  on: {
    Close: () => null,
    Open: (_, { index }) => index,
  },
  schema: Schema.NullOr(Schema.Number),
});

const PostVoteButtons = (props: {
  readonly disabled: () => boolean;
  readonly onVote: (vote: "like" | "dislike") => void;
  readonly summary: () => VotesSummary;
}) => (
  <div class={actionsRowClass}>
    {() => (
      <Button
        disabled={props.disabled}
        onClick={() => props.onVote("like")}
        size="sm"
        variant={props.summary().userVote === "like" ? "solid" : "outline"}
      >
        <IconThumbsUp size={15} />
        {props.summary().likes}
      </Button>
    )}
    {() => (
      <Button
        disabled={props.disabled}
        onClick={() => props.onVote("dislike")}
        size="sm"
        variant={props.summary().userVote === "dislike" ? "danger" : "outline"}
      >
        <IconThumbsDown size={15} />
        {props.summary().dislikes}
      </Button>
    )}
  </div>
);

const renderVideoPlayer = (videoKey: string, thumbnailKey: string) =>
  element("media-controller", {
    children: [
      <video
        class={videoElClass}
        controls
        playsinline
        poster={assetUrl(thumbnailKey)}
        preload="metadata"
        slot="media"
        src={assetUrl(videoKey)}
      />,
      element("media-control-bar", {
        children: [
          element("media-play-button", {}),
          element("media-mute-button", {}),
          element("media-volume-range", {}),
          element("media-time-range", {}),
          element("media-time-display", { showduration: "" }),
          element("media-playback-rate-button", {}),
          element("media-fullscreen-button", {}),
        ],
      }),
    ],
    class: mediaControllerClass,
  });

const PostDetailPage = (match: Route.MatchHandle<typeof postDetailRoute>) =>
  Effect.gen(function* () {
    const votes = yield* useMachine(votesMachine);
    const comments = yield* useMachine(commentsMachine);
    const commentDraft = yield* useMachine(commentDraftMachine);
    const editHistory = yield* useMachine(editHistoryMachine);
    const editModal = yield* useMachine(editPostMachine);
    const playlistModal = yield* useMachine(playlistModalMachine);
    const reportModal = yield* useMachine(reportModalMachine);
    const lightbox = yield* useMachine(lightboxMachine);

    const postId = match.params.postId;

    votes.run({ action: "load", postId });
    comments.run({ action: "load", postId });
    editHistory.run({ postId });

    watch(() => {
      const result = votes.result();
      if (result !== undefined && result !== null) {
        votes.send.Set({ summary: result });
        votes.reset();
      }
    });

    watch(() => {
      const result = comments.result();
      if (result !== undefined && result !== null) {
        comments.send.SetComments({ comments: result });
        comments.reset();
      }
    });

    watch(() => {
      const result = editHistory.result();
      if (result !== undefined && result !== null) {
        editHistory.send.SetEdits({ edits: result });
        editHistory.reset();
      }
    });

    watch(() => {
      const result = editModal.result();
      if (result === true) {
        editModal.send.Close();
        editModal.reset();
        editHistory.run({ postId });
      }
    });

    watch(() => {
      const result = playlistModal.result();
      if (result !== undefined && result !== null) {
        playlistModal.send.SetPlaylists({ playlists: result });
        playlistModal.reset();
      }
    });

    watch(() => {
      const result = reportModal.result();
      if (result === true) {
        reportModal.send.Close();
        reportModal.reset();
      }
    });

    const isSignedIn = () => match.context().user !== null;
    const capabilities = () => match.context().capabilities;

    const canEditDirect = () =>
      hasPermissionOnOwned({
        any: "posts:edit-any",
        capabilities: capabilities(),
        own: "posts:edit-own",
        ownerId: match.data().user.id,
      });

    const canSuggestEdit = () =>
      !canEditDirect() &&
      hasPermission({
        capabilities: capabilities(),
        permission: "posts:suggest-edit",
      });

    const canManagePlaylists = () =>
      isSignedIn() &&
      hasPermission({
        capabilities: capabilities(),
        permission: "playlists:edit-own",
      });

    const openEditModal = (mode: "direct" | "suggest") => {
      const { post, tags } = match.data();
      editModal.send.Open({
        animeTitle: post.animeTitle ?? "",
        chapterNumber:
          post.chapterNumber !== null ? String(post.chapterNumber) : "",
        description: post.description,
        episodeNumber:
          post.episodeNumber !== null ? String(post.episodeNumber) : "",
        mode,
        seasonNumber:
          post.seasonNumber !== null ? String(post.seasonNumber) : "",
        source: post.source ?? "",
        sourceType: post.sourceType ?? "",
        tagsText: tags.map((tag) => tag.name).join(", "),
        title: post.title,
        volumeNumber:
          post.volumeNumber !== null ? String(post.volumeNumber) : "",
      });
    };

    const handleVote = (vote: "like" | "dislike") => {
      if (!isSignedIn()) {
        return;
      }
      const current = votes.value().userVote;
      if (current === vote) {
        votes.run({ action: "remove", postId });
      } else {
        votes.run({ action: "set", postId, vote });
      }
    };

    const handleAddComment = (event: SubmitEvent) => {
      event.preventDefault();
      const content = commentDraft.value().draft.trim();
      if (content.length === 0) {
        return;
      }
      comments.run({ action: "add", content, postId });
      commentDraft.send.SetDraft({ text: "" });
    };

    const handleSaveCommentEdit = (commentId: number) => {
      const content = commentDraft.value().editingText.trim();
      if (content.length === 0) {
        return;
      }
      comments.run({ action: "update", commentId, content, postId });
      commentDraft.send.CancelEdit();
    };

    const bindLightboxDialog = (el: HTMLElement) => {
      if (!(el instanceof HTMLDialogElement)) {
        return;
      }
      watch(() => {
        const isOpen = lightbox.value() !== null;
        if (isOpen && !el.open) {
          el.showModal();
        } else if (!isOpen && el.open) {
          el.close();
        }
      });
    };

    const galleryKeys = () => {
      const data = match.data();
      return data.images.length > 0 ? data.images : [data.post.thumbnailKey];
    };

    return (
      <div class={pageClass}>
        <section class={mediaCardClass}>
          {() => {
            const { post } = match.data();
            if (post.videoKey !== null) {
              return renderVideoPlayer(post.videoKey, post.thumbnailKey);
            }
            const images = galleryKeys();
            return (
              <div class={galleryGridClass}>
                {For({
                  children: (imageKey, index) => (
                    <button
                      aria-label={`Open image ${index() + 1}`}
                      class={galleryButtonClass}
                      onClick={() => lightbox.send.Open({ index: index() })}
                      type="button"
                    >
                      <img
                        alt={`${post.title} (${index() + 1})`}
                        class={galleryImgClass}
                        src={assetUrl(imageKey)}
                      />
                    </button>
                  ),
                  each: () => images,
                  key: (imageKey) => imageKey,
                })}
              </div>
            );
          }}
        </section>

        <dialog
          aria-label="Image lightbox"
          class={lightboxDialogClass}
          onCancel={(event) => {
            event.preventDefault();
            lightbox.send.Close();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              lightbox.send.Close();
            }
          }}
          ref={bindLightboxDialog}
        >
          {Show({
            children: (activeIndex) => {
              const images = galleryKeys();
              const idx = activeIndex();
              const currentKey = images[idx] ?? images[0] ?? "";
              return (
                <div>
                  <div class={lightboxHeaderClass}>
                    <span>
                      Image {idx + 1} of {images.length}
                    </span>
                    <IconButton
                      aria-label="Close lightbox"
                      onClick={() => lightbox.send.Close()}
                      size="sm"
                    >
                      <IconX size={16} />
                    </IconButton>
                  </div>
                  <div class={lightboxImageWrapClass}>
                    {Show({
                      children: (
                        <IconButton
                          aria-label="Previous image"
                          onClick={() =>
                            lightbox.send.Open({
                              index: (idx - 1 + images.length) % images.length,
                            })
                          }
                          size="md"
                          variant="outline"
                        >
                          <IconChevronLeft size={18} />
                        </IconButton>
                      ),
                      when: () => images.length > 1,
                    })}
                    <img
                      alt={match.data().post.title}
                      class={lightboxImgClass}
                      src={assetUrl(currentKey)}
                    />
                    {Show({
                      children: (
                        <IconButton
                          aria-label="Next image"
                          onClick={() =>
                            lightbox.send.Open({
                              index: (idx + 1) % images.length,
                            })
                          }
                          size="md"
                          variant="outline"
                        >
                          <IconChevronRight size={18} />
                        </IconButton>
                      ),
                      when: () => images.length > 1,
                    })}
                  </div>
                </div>
              );
            },
            when: lightbox.value,
          })}
        </dialog>

        <header class={headerRowClass}>
          <div class={titleColClass}>
            <h1 class={titleClass}>{() => match.data().post.title}</h1>
            <div class={actionsRowClass}>
              <Link
                class={accentLinkClass}
                params={() => ({ id: match.data().user.id })}
                to={userRoute}
              >
                <IconUser size={14} /> {() => match.data().user.name}
              </Link>
              <span class={metaLabelClass}>
                {() => formatDate(match.data().post.createdAt)}
              </span>
            </div>
          </div>

          <div class={actionsRowClass}>
            <PostVoteButtons
              disabled={() => !isSignedIn() || votes.running()}
              onVote={handleVote}
              summary={votes.value}
            />

            {Show({
              children: (
                <Button
                  onClick={() => {
                    playlistModal.send.Open();
                    playlistModal.run({ action: "load", postId });
                  }}
                  size="sm"
                  variant="outline"
                >
                  <IconBookmarkPlus size={15} />
                  Playlist
                </Button>
              ),
              when: canManagePlaylists,
            })}

            {Show({
              children: (
                <Button
                  onClick={() => openEditModal("direct")}
                  size="sm"
                  variant="outline"
                >
                  <IconPencil size={15} />
                  Edit
                </Button>
              ),
              when: canEditDirect,
            })}

            {Show({
              children: (
                <Button
                  onClick={() => openEditModal("suggest")}
                  size="sm"
                  variant="outline"
                >
                  <IconPencil size={15} />
                  Suggest Edit
                </Button>
              ),
              when: canSuggestEdit,
            })}

            {Show({
              children: (
                <Button
                  onClick={() => reportModal.send.Open()}
                  size="sm"
                  variant="ghost"
                >
                  <IconTriangleAlert size={15} />
                  Report
                </Button>
              ),
              when: isSignedIn,
            })}
          </div>
        </header>

        <section class={panelClass}>
          <p class={descriptionClass}>{() => match.data().post.description}</p>

          <div class={metaGridClass}>
            {Show({
              children: (seriesTitle) => (
                <div class={metaItemClass}>
                  <span class={metaLabelClass}>Series</span>
                  <Link
                    class={accentLinkClass}
                    params={() => ({ seriesTitle: seriesTitle() })}
                    to={seriesRoute}
                  >
                    {seriesTitle}
                  </Link>
                </div>
              ),
              when: () => match.data().post.animeTitle,
            })}

            {Show({
              children: () => {
                const p = match.data().post;
                const parts = [
                  p.seasonNumber !== null ? `S${p.seasonNumber}` : null,
                  p.episodeNumber !== null ? `Ep ${p.episodeNumber}` : null,
                  p.volumeNumber !== null ? `Vol ${p.volumeNumber}` : null,
                  p.chapterNumber !== null ? `Ch ${p.chapterNumber}` : null,
                ].filter((part) => part !== null);
                return (
                  <div class={metaItemClass}>
                    <span class={metaLabelClass}>Placement</span>
                    <span class={metaValueClass}>{parts.join(" · ")}</span>
                  </div>
                );
              },
              when: () => {
                const p = match.data().post;
                return (
                  p.seasonNumber !== null ||
                  p.episodeNumber !== null ||
                  p.volumeNumber !== null ||
                  p.chapterNumber !== null
                );
              },
            })}

            {Show({
              children: (sourceUrl) => (
                <div class={metaItemClass}>
                  <span class={metaLabelClass}>Source</span>
                  <a
                    class={accentLinkClass}
                    href={sourceUrl()}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    External link
                  </a>
                </div>
              ),
              when: () => match.data().post.source,
            })}

            {Show({
              children: (related) => (
                <div class={metaItemClass}>
                  <span class={metaLabelClass}>Related Post</span>
                  <Link
                    class={accentLinkClass}
                    params={() => ({ postId: related().id })}
                    to={postDetailRoute}
                  >
                    {() => related().title}
                  </Link>
                </div>
              ),
              when: () => match.data().relatedPost,
            })}
          </div>

          {Show({
            children: (
              <div class={tagsRowClass}>
                {For({
                  children: (tag) => (
                    <Link
                      class={tagLinkClass}
                      params={{ tag: tag.name }}
                      to={postsTagRoute}
                    >
                      #{tag.name}
                    </Link>
                  ),
                  each: () => match.data().tags,
                  key: (tag) => tag.id,
                })}
              </div>
            ),
            when: () => match.data().tags.length > 0,
          })}
        </section>

        <section class={panelClass}>
          <h2 class={sectionTitleClass}>
            <IconMessageSquare size={18} />
            {() => `Comments (${comments.value().length})`}
          </h2>

          {Show({
            children: (
              <form class={formStackClass} onSubmit={handleAddComment}>
                <Textarea
                  aria-label="Add a comment"
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLTextAreaElement) {
                      commentDraft.send.SetDraft({ text: target.value });
                    }
                  }}
                  placeholder="Share notes about timing, spacing, or key animation..."
                  rows={3}
                  value={() => commentDraft.value().draft}
                />
                <div>
                  <Button
                    disabled={() =>
                      comments.running() ||
                      commentDraft.value().draft.trim().length === 0
                    }
                    size="sm"
                    type="submit"
                    variant="solid"
                  >
                    Post Comment
                  </Button>
                </div>
              </form>
            ),
            when: () => isSignedIn() && !capabilities().suspended,
          })}

          {Show({
            children: (
              <div class={listStackClass}>
                {For({
                  children: (comment) => {
                    const canEditComment = () =>
                      hasPermissionOnOwned({
                        any: "comments:edit-any",
                        capabilities: capabilities(),
                        own: "comments:edit-own",
                        ownerId: comment.userId,
                      });
                    const canDeleteComment = () =>
                      hasPermissionOnOwned({
                        any: "comments:delete-any",
                        capabilities: capabilities(),
                        own: "comments:delete-own",
                        ownerId: comment.userId,
                      });
                    const isEditing = () =>
                      commentDraft.value().editingId === comment.id;

                    return (
                      <div class={subCardClass}>
                        <div class={rowBetweenClass}>
                          <div class={actionsRowClass}>
                            <Link
                              class={accentLinkClass}
                              params={{ id: comment.userId }}
                              to={userRoute}
                            >
                              {comment.userName}
                            </Link>
                            <span class={metaLabelClass}>
                              {formatDate(comment.createdAt)}
                            </span>
                          </div>
                          <div class={actionsRowClass}>
                            {Show({
                              children: (
                                <IconButton
                                  aria-label="Edit comment"
                                  onClick={() =>
                                    commentDraft.send.StartEdit({
                                      commentId: comment.id,
                                      text: comment.content,
                                    })
                                  }
                                  size="xs"
                                >
                                  <IconPencil size={13} />
                                </IconButton>
                              ),
                              when: canEditComment,
                            })}
                            {Show({
                              children: (
                                <IconButton
                                  aria-label="Delete comment"
                                  disabled={comments.running}
                                  onClick={() =>
                                    comments.run({
                                      action: "delete",
                                      commentId: comment.id,
                                      postId,
                                    })
                                  }
                                  size="xs"
                                >
                                  <IconTrash2 size={13} />
                                </IconButton>
                              ),
                              when: canDeleteComment,
                            })}
                          </div>
                        </div>

                        {Show({
                          children: (
                            <div class={formStackClass}>
                              <Textarea
                                aria-label="Edit comment text"
                                onInput={(event) => {
                                  const target = event.currentTarget;
                                  if (target instanceof HTMLTextAreaElement) {
                                    commentDraft.send.SetEditText({
                                      text: target.value,
                                    });
                                  }
                                }}
                                rows={2}
                                value={() => commentDraft.value().editingText}
                              />
                              <div class={actionsRowClass}>
                                <Button
                                  disabled={comments.running}
                                  onClick={() =>
                                    handleSaveCommentEdit(comment.id)
                                  }
                                  size="xs"
                                  variant="solid"
                                >
                                  Save
                                </Button>
                                <Button
                                  onClick={() => commentDraft.send.CancelEdit()}
                                  size="xs"
                                  variant="ghost"
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ),
                          fallback: (
                            <p class={descriptionClass}>{comment.content}</p>
                          ),
                          when: isEditing,
                        })}
                      </div>
                    );
                  },
                  each: comments.value,
                  key: (comment) => comment.id,
                })}
              </div>
            ),
            fallback: (
              <EmptyState
                description="Be the first to leave a note on this cut."
                title="No comments yet"
              />
            ),
            when: () => comments.value().length > 0,
          })}
        </section>

        <section class={panelClass}>
          <h2 class={sectionTitleClass}>Edit History</h2>
          {Show({
            children: (
              <div class={listStackClass}>
                {For({
                  children: (entry) => (
                    <div class={subCardClass}>
                      <div class={rowBetweenClass}>
                        <span class={metaValueClass}>
                          Suggested by {entry.suggestedByName}
                        </span>
                        <div class={actionsRowClass}>
                          <Badge
                            tone={
                              entry.status === "approved"
                                ? "success"
                                : entry.status === "rejected"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {entry.status}
                          </Badge>
                          <span class={metaLabelClass}>
                            {formatDate(entry.createdAt)}
                          </span>
                        </div>
                      </div>
                      <span class={metaLabelClass}>
                        Fields changed:{" "}
                        {Object.keys(entry.payload).join(", ") || "metadata"}
                      </span>
                    </div>
                  ),
                  each: editHistory.value,
                  key: (entry) => entry.id,
                })}
              </div>
            ),
            fallback: (
              <p class={metaLabelClass}>No edit suggestions recorded yet.</p>
            ),
            when: () => editHistory.value().length > 0,
          })}
        </section>

        <DialogModal
          onClose={() => editModal.send.Close()}
          open={() => editModal.value().open}
          title={
            editModal.value().mode === "direct"
              ? "Edit Post"
              : "Suggest Post Edit"
          }
        >
          <form
            class={formStackClass}
            onSubmit={(event) => {
              event.preventDefault();
              editModal.run({
                expectedVersion: match.data().post.version,
                postId,
              });
            }}
          >
            <Field label="Title" required>
              <Input
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    editModal.send.Patch({ title: target.value });
                  }
                }}
                required
                value={() => editModal.value().title}
              />
            </Field>

            <Field label="Description" required>
              <Textarea
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLTextAreaElement) {
                    editModal.send.Patch({ description: target.value });
                  }
                }}
                required
                rows={3}
                value={() => editModal.value().description}
              />
            </Field>

            <div class={formTwoColClass}>
              <Field label="Series / Anime Title">
                <Input
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLInputElement) {
                      editModal.send.Patch({ animeTitle: target.value });
                    }
                  }}
                  value={() => editModal.value().animeTitle}
                />
              </Field>

              <Field label="Source Type">
                <Select
                  onChange={(event) => {
                    const target = event.currentTarget;
                    if (
                      target instanceof HTMLSelectElement &&
                      (target.value === "" ||
                        target.value === "movie" ||
                        target.value === "tv_series")
                    ) {
                      editModal.send.Patch({ sourceType: target.value });
                    }
                  }}
                  value={() => editModal.value().sourceType}
                >
                  <option value="">None</option>
                  <option value="tv_series">TV Series</option>
                  <option value="movie">Movie</option>
                </Select>
              </Field>
            </div>

            <div class={formTwoColClass}>
              <Field label="Season #">
                <Input
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLInputElement) {
                      editModal.send.Patch({ seasonNumber: target.value });
                    }
                  }}
                  type="number"
                  value={() => editModal.value().seasonNumber}
                />
              </Field>
              <Field label="Episode #">
                <Input
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLInputElement) {
                      editModal.send.Patch({ episodeNumber: target.value });
                    }
                  }}
                  type="number"
                  value={() => editModal.value().episodeNumber}
                />
              </Field>
            </div>

            <Field label="Source URL">
              <Input
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    editModal.send.Patch({ source: target.value });
                  }
                }}
                placeholder="https://..."
                type="url"
                value={() => editModal.value().source}
              />
            </Field>

            {Show({
              children: (
                <Field label="Tags (comma-separated)">
                  <Input
                    onInput={(event) => {
                      const target = event.currentTarget;
                      if (target instanceof HTMLInputElement) {
                        editModal.send.Patch({ tagsText: target.value });
                      }
                    }}
                    value={() => editModal.value().tagsText}
                  />
                </Field>
              ),
              when: () => editModal.value().mode === "direct",
            })}

            <div class={actionsRowClass}>
              <Button
                disabled={editModal.running}
                type="submit"
                variant="solid"
              >
                {() =>
                  editModal.running()
                    ? "Saving..."
                    : editModal.value().mode === "direct"
                      ? "Save Changes"
                      : "Submit Suggestion"
                }
              </Button>
              <Button
                onClick={() => editModal.send.Close()}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => playlistModal.send.Close()}
          open={() => playlistModal.value().open}
          title="Save to Playlist"
        >
          {Show({
            children: <Spinner size={18} />,
            when: () =>
              playlistModal.running() &&
              playlistModal.value().playlists.length === 0,
          })}

          <div class={listStackClass}>
            {For({
              children: (playlist) => (
                <div class={rowBetweenClass}>
                  <span class={metaValueClass}>{playlist.title}</span>
                  <Button
                    disabled={playlistModal.running}
                    onClick={() =>
                      playlistModal.run({
                        action: "toggle",
                        containsPost: playlist.contains_post,
                        playlistId: playlist.id,
                        postId,
                      })
                    }
                    size="xs"
                    variant={playlist.contains_post ? "solid" : "outline"}
                  >
                    {playlist.contains_post ? <IconCheck size={13} /> : null}
                    {playlist.contains_post ? "Saved" : "Add"}
                  </Button>
                </div>
              ),
              each: () => playlistModal.value().playlists,
              key: (playlist) => playlist.id,
            })}
          </div>

          <form
            class={formStackClass}
            onSubmit={(event) => {
              event.preventDefault();
              const title = playlistModal.value().newTitle.trim();
              if (title.length === 0) {
                return;
              }
              playlistModal.run({ action: "create", postId, title });
              playlistModal.send.SetNewTitle({ title: "" });
            }}
          >
            <Field label="Create new playlist">
              <Input
                onInput={(event) => {
                  const target = event.currentTarget;
                  if (target instanceof HTMLInputElement) {
                    playlistModal.send.SetNewTitle({ title: target.value });
                  }
                }}
                placeholder="Playlist title..."
                value={() => playlistModal.value().newTitle}
              />
            </Field>
            <div>
              <Button
                disabled={playlistModal.running}
                size="sm"
                type="submit"
                variant="outline"
              >
                Create & Add
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => reportModal.send.Close()}
          open={() => reportModal.value().open}
          title="Report Post"
        >
          <form
            class={formStackClass}
            onSubmit={(event) => {
              event.preventDefault();
              reportModal.run({ postId });
            }}
          >
            <Field label="Reason">
              <Select
                onChange={(event) => {
                  const target = event.currentTarget;
                  if (
                    target instanceof HTMLSelectElement &&
                    (target.value === "duplicate" ||
                      target.value === "poor_quality" ||
                      target.value === "unrelated")
                  ) {
                    reportModal.send.SetReason({ reason: target.value });
                  }
                }}
                value={() => reportModal.value().reason}
              >
                <option value="duplicate">
                  {REPORT_REASON_LABELS.duplicate}
                </option>
                <option value="poor_quality">
                  {REPORT_REASON_LABELS.poor_quality}
                </option>
                <option value="unrelated">
                  {REPORT_REASON_LABELS.unrelated}
                </option>
              </Select>
            </Field>

            <div class={actionsRowClass}>
              <Button
                disabled={reportModal.running}
                type="submit"
                variant="danger"
              >
                {() => (reportModal.running() ? "Submitting..." : "Submit Report")}
              </Button>
              <Button
                onClick={() => reportModal.send.Close()}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogModal>
      </div>
    );
  });

export default PostDetailPage;
