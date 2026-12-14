/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { watch } from "sigil/signal";
import { copyPostLink } from "src/app/copy-post-link";
import {
  loginRoute,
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
  approveEdit,
  fetchPostEdits,
  PostEditsResultSchema,
  proposeEdit,
  rejectEdit,
} from "src/lib/api/post-edits";
import {
  fetchSeriesHub,
  SeriesHubResultSchema,
  updatePost,
} from "src/lib/api/posts";
import {
  fetchPostVotes,
  PostVotesSummarySchema,
  removePostVote,
  setPostVote,
} from "src/lib/api/votes";
import { hasPermission, hasPermissionOnOwned } from "src/lib/auth/capabilities";
import {
  postSourceSchema,
  postVoteSchema,
} from "src/lib/db/schema/sakuga.utils";
import { asPostId } from "src/lib/ids";
import { deTokenizeForEditing } from "src/lib/mentions/mentions";
import { getSeriesNavigation } from "src/lib/posts/series-hubs";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { CommentContent, useMentionTextarea } from "src/ui/comment-mention-box";
import { Badge, EmptyState } from "src/ui/feedback";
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
  IconX,
} from "src/ui/icons";
import { usePostImageGallery } from "src/ui/image-gallery";
import { ConfirmationDialog, DialogModal } from "src/ui/overlay";
import { usePostModals } from "src/ui/post-modals";
import {
  useSakugaVideoPlayer,
  useVideoMetadataControls,
} from "src/ui/video-player";
import { formatDateUtc } from "src/utils/date-format";

import { PostCard, type PostCardActions } from "./PostCard";

type CommentItem = Schema.Schema.Type<typeof CommentsListSchema>[number];
type EditHistoryItem = Schema.Schema.Type<typeof PostEditsResultSchema>[number];
type VotesSummary = Schema.Schema.Type<typeof PostVotesSummarySchema>;

const avatarCircleClass = css.class({
  alignItems: "center",
  backgroundColor: "$accent-100",
  borderRadius: "full",
  color: "$accent-800",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "semibold",
  height: 6,
  justifyContent: "center",
  overflow: "hidden",
  width: 6,
  _dark: {
    backgroundColor: "$accent-950",
    color: "$accent-200",
  },
});

const avatarImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const diffTableClass = css.class({
  borderCollapse: "collapse",
  fontSize: "xs",
  marginTop: 2,
  width: "full",
});

const diffThClass = css.class({
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  color: "$tone-600",
  fontWeight: "semibold",
  paddingBlock: 1.5,
  paddingInline: 2,
  textAlign: "left",
  _dark: {
    borderBottomColor: "$tone-700",
    color: "$tone-400",
  },
});

const diffTdClass = css.class({
  borderBottomColor: "$tone-100",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  paddingBlock: 1.5,
  paddingInline: 2,
  verticalAlign: "top",
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const diffBeforeClass = css.class({
  backgroundColor: "$danger-50",
  color: "$danger-800",
  _dark: {
    backgroundColor: "$danger-950/30",
    color: "$danger-200",
  },
});

const diffAfterClass = css.class({
  backgroundColor: "$success-50",
  color: "$success-800",
  _dark: {
    backgroundColor: "$success-950/40",
    color: "$success-200",
  },
});

const seriesNavGridClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
});

const seriesNavCardClass = css.class({
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  display: "flex",
  flexDirection: "column",
  gap: 1,
  padding: 3,
  textDecoration: "none",
  transition: "colors",
  _hover: {
    borderColor: "$accent-500",
  },
  _dark: {
    borderColor: "$tone-800",
    color: "$tone-100",
  },
});

const moreSeriesGridClass = css.class({
  display: "grid",
  gap: 4,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
});

const readOnlyVoteClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "inline-flex",
  fontSize: "sm",
  fontVariantNumeric: "tabular-nums",
  gap: 3,
  _dark: {
    color: "$tone-400",
  },
});

const UserAvatar = (props: {
  readonly image?: string | null;
  readonly name: string;
}) => (
  <span aria-hidden="true" class={avatarCircleClass}>
    {props.image ? (
      <img alt="" class={avatarImgClass} src={props.image} />
    ) : (
      props.name.slice(0, 1).toUpperCase()
    )}
  </span>
);

type DiffPrimitive = string | number | null | undefined;

const formatDiffVal = (value: DiffPrimitive): string => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  return String(value);
};

const EDIT_FIELD_KEYS = [
  { key: "title", label: "Title" },
  { key: "description", label: "Description" },
  { key: "animeTitle", label: "Series" },
  { key: "seasonNumber", label: "Season" },
  { key: "episodeNumber", label: "Episode" },
  { key: "volumeNumber", label: "Volume" },
  { key: "chapterNumber", label: "Chapter" },
  { key: "source", label: "Source URL" },
] as const;

const INITIAL_SERIES_HUB: typeof SeriesHubResultSchema.Type = {
  posts: [],
  title: "",
};

const INITIAL_NULL_ID: number | null = null;

const COMMENT_DRAFT_PREFIX = "vitesakuga:comment-draft:";

const readCommentDraft = (postId: number): string => {
  if (globalThis.window === undefined) {
    return "";
  }
  try {
    return (
      globalThis.window.localStorage.getItem(
        `${COMMENT_DRAFT_PREFIX}${postId}`,
      ) ?? ""
    );
  } catch {
    return "";
  }
};

const writeCommentDraft = (postId: number, text: string): void => {
  if (globalThis.window === undefined) {
    return;
  }
  try {
    const storageKey = `${COMMENT_DRAFT_PREFIX}${postId}`;
    if (text.trim().length === 0) {
      globalThis.window.localStorage.removeItem(storageKey);
    } else {
      globalThis.window.localStorage.setItem(storageKey, text);
    }
  } catch {
    // ignore storage errors
  }
};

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

const formatDate = (iso: string): string => formatDateUtc(iso);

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

const editReviewMachine = valueMachine({
  events: {},
  initial: 0,
  name: "post-detail-edit-review",
  schema: Schema.Number,
  task: {
    input: Schema.Struct({
      action: Schema.Literals(["approve", "reject"]),
      editId: Schema.Number,
      postId: Schema.Number,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const reactivity = yield* Reactivity.Reactivity;
        const operationKey = `edit-${input.action}-${input.editId}-${Date.now()}`;
        const effect =
          input.action === "approve"
            ? approveEdit({ editId: input.editId, operationKey }).pipe(
                Effect.as(true),
              )
            : rejectEdit({ editId: input.editId, operationKey }).pipe(
                Effect.as(true),
              );
        const ok = yield* effect.pipe(
          Effect.catch((error) =>
            Effect.sync(() => {
              toaster.push({
                description: error.message,
                kind: "error",
                title:
                  input.action === "approve"
                    ? "Could not approve edit"
                    : "Could not reject edit",
              });
              return false;
            }),
          ),
        );
        if (ok) {
          yield* reactivity.invalidate([
            key("post", input.postId),
            key("postEdits", input.postId),
          ]);
          toaster.push({
            kind: "success",
            title:
              input.action === "approve"
                ? "Edit suggestion approved"
                : "Edit suggestion rejected",
          });
        }
        return ok;
      }),
    success: Schema.Boolean,
  },
});

const seriesHubMachine = valueMachine({
  events: {},
  initial: INITIAL_SERIES_HUB,
  name: "post-detail-series-hub",
  schema: SeriesHubResultSchema,
  task: {
    input: Schema.Struct({ seriesTitle: Schema.String }),
    run: ({ input }) =>
      fetchSeriesHub({ seriesTitle: input.seriesTitle }).pipe(
        Effect.catch(() =>
          Effect.succeed({ posts: [], title: input.seriesTitle }),
        ),
      ),
    success: SeriesHubResultSchema,
  },
});

const PostVoteButtons = (props: {
  readonly canMutate: () => boolean;
  readonly disabled: () => boolean;
  readonly isSignedIn: () => boolean;
  readonly onVote: (vote: "like" | "dislike") => void;
  readonly summary: () => VotesSummary;
}) => (
  <div class={actionsRowClass}>
    {() => {
      if (props.isSignedIn() && !props.canMutate()) {
        return (
          <div
            class={readOnlyVoteClass}
            title="Voting disabled while suspended"
          >
            <span>
              <IconThumbsUp size={15} /> {props.summary().likes}
            </span>
            <span>
              <IconThumbsDown size={15} /> {props.summary().dislikes}
            </span>
          </div>
        );
      }
      const signedIn = props.isSignedIn();
      return (
        <>
          <Button
            aria-label={signedIn ? "Like post" : "Sign in to like this post"}
            aria-pressed={props.summary().userVote === "like"}
            disabled={props.disabled}
            onClick={() => props.onVote("like")}
            size="sm"
            {...(!signedIn ? { title: "Sign in to vote" } : {})}
            variant={props.summary().userVote === "like" ? "solid" : "outline"}
          >
            <IconThumbsUp size={15} />
            {props.summary().likes}
          </Button>
          <Button
            aria-label={
              signedIn ? "Dislike post" : "Sign in to dislike this post"
            }
            aria-pressed={props.summary().userVote === "dislike"}
            disabled={props.disabled}
            onClick={() => props.onVote("dislike")}
            size="sm"
            {...(!signedIn ? { title: "Sign in to vote" } : {})}
            variant={
              props.summary().userVote === "dislike" ? "danger" : "outline"
            }
          >
            <IconThumbsDown size={15} />
            {props.summary().dislikes}
          </Button>
        </>
      );
    }}
  </div>
);

const PostDetailPage = (match: Route.MatchHandle<typeof postDetailRoute>) =>
  Effect.gen(function* () {
    const votes = yield* useMachine(votesMachine);
    const comments = yield* useMachine(commentsMachine);
    const commentDraft = yield* useMachine(commentDraftMachine);
    const editHistory = yield* useMachine(editHistoryMachine);
    const editModal = yield* useMachine(editPostMachine);
    const editReview = yield* useMachine(editReviewMachine);
    const seriesHub = yield* useMachine(seriesHubMachine);
    const modals = yield* usePostModals();
    const toaster = yield* ToasterService;
    const relatedCardActions: PostCardActions = {
      onShare: (postId) => copyPostLink({ postId, toaster }),
    };

    const deleteCommentId = yield* useMachine(
      valueMachine({
        events: { Close: {}, Open: { commentId: Schema.Number } },
        initial: INITIAL_NULL_ID,
        name: "post-detail-delete-comment-confirm",
        on: {
          Close: () => null,
          Open: (_, { commentId }) => commentId,
        },
        schema: Schema.NullOr(Schema.Number),
      }),
    );

    const rejectEditId = yield* useMachine(
      valueMachine({
        events: { Close: {}, Open: { editId: Schema.Number } },
        initial: INITIAL_NULL_ID,
        name: "post-detail-reject-edit-confirm",
        on: {
          Close: () => null,
          Open: (_, { editId }) => editId,
        },
        schema: Schema.NullOr(Schema.Number),
      }),
    );

    const postId = match.params.postId;

    const savedDraft = readCommentDraft(postId);
    if (savedDraft.length > 0) {
      commentDraft.send.SetDraft({ text: savedDraft });
    }

    votes.run({ action: "load", postId });
    comments.run({ action: "load", postId });
    editHistory.run({ postId });

    const initialSeriesTitle = match.data().post.animeTitle;
    if (initialSeriesTitle !== null && initialSeriesTitle.trim().length > 0) {
      seriesHub.run({ seriesTitle: initialSeriesTitle });
    }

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
      const result = editReview.result();
      if (result === true) {
        editReview.reset();
        editHistory.run({ postId });
      }
    });

    const isSignedIn = () => match.context().user !== null;
    const capabilities = () => match.context().capabilities;
    const canMutate = () =>
      capabilities().hasMutationActor && !capabilities().suspended;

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

    const canReportPost = () =>
      canMutate() && capabilities().actorId !== match.data().user.id;

    const canReviewEdits = () =>
      canMutate() &&
      (hasPermission({
        capabilities: capabilities(),
        permission: "edits:approve",
      }) ||
        capabilities().actorId === match.data().user.id);

    const videoMetadata = () => match.data().post.videoMetadata;

    const videoControls = yield* useVideoMetadataControls({
      metadata: videoMetadata,
    });

    const galleryKeys = () => {
      const data = match.data();
      return data.images.length > 0 ? data.images : [data.post.thumbnailKey];
    };

    const videoPlayerView =
      match.data().post.videoKey !== null
        ? yield* useSakugaVideoPlayer({
            thumbnailKey: () => match.data().post.thumbnailKey,
            videoKey: () => match.data().post.videoKey ?? "",
            videoMetadata,
          })
        : null;

    const imageGalleryView =
      match.data().post.videoKey === null
        ? yield* usePostImageGallery({
            images: galleryKeys,
            title: () => match.data().post.title,
          })
        : null;

    const newCommentMentionBox = yield* useMentionTextarea({
      ariaLabel: "Add a comment",
      onChange: (text) => {
        commentDraft.send.SetDraft({ text });
        writeCommentDraft(postId, text);
      },
      placeholder:
        "Share notes about timing, spacing, or key animation... (Markdown & @mentions supported)",
      rows: 3,
      value: () => commentDraft.value().draft,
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
      if (!canMutate()) {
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
      writeCommentDraft(postId, "");
    };

    const handleSaveCommentEdit = (commentId: number) => {
      const content = commentDraft.value().editingText.trim();
      if (content.length === 0) {
        return;
      }
      comments.run({ action: "update", commentId, content, postId });
      commentDraft.send.CancelEdit();
    };

    const seriesPosts = () => seriesHub.result()?.posts ?? [];

    const seriesNavigation = () => {
      const list = seriesPosts();
      return list.length > 0 ? getSeriesNavigation(list, postId) : null;
    };

    const moreFromSeries = () =>
      seriesPosts()
        .filter((item) => Number(item.id) !== postId)
        .slice(0, 6);

    const suggestedDiffRows = () => {
      const draft = editModal.value();
      const post = match.data().post;
      const pairs: Array<{
        readonly current: string;
        readonly field: string;
        readonly suggested: string;
      }> = [];
      const check = (label: string, current: DiffPrimitive, next: string) => {
        const cur = formatDiffVal(current);
        const nxt = formatDiffVal(next.trim());
        if (cur !== nxt) {
          pairs.push({ current: cur, field: label, suggested: nxt });
        }
      };
      check("Title", post.title, draft.title);
      check("Description", post.description, draft.description);
      check("Series", post.animeTitle, draft.animeTitle);
      check("Source Type", post.sourceType, draft.sourceType);
      check("Season", post.seasonNumber, draft.seasonNumber);
      check("Episode", post.episodeNumber, draft.episodeNumber);
      check("Volume", post.volumeNumber, draft.volumeNumber);
      check("Chapter", post.chapterNumber, draft.chapterNumber);
      check("Source URL", post.source, draft.source);
      return pairs;
    };

    return (
      <div class={pageClass}>
        <section class={mediaCardClass}>
          {videoPlayerView ?? imageGalleryView}
        </section>

        <header class={headerRowClass}>
          <div class={titleColClass}>
            <h1 class={titleClass}>{() => match.data().post.title}</h1>
            <div class={actionsRowClass}>
              <Link
                class={accentLinkClass}
                params={{ id: match.data().user.id }}
                to={userRoute}
              >
                <UserAvatar
                  image={match.data().user.image}
                  name={match.data().user.name}
                />
                {() => match.data().user.name}
              </Link>
              <span class={metaLabelClass}>
                {() => formatDate(match.data().post.createdAt)}
              </span>
            </div>
          </div>

          <div class={actionsRowClass}>
            <PostVoteButtons
              canMutate={canMutate}
              disabled={() => !canMutate() || votes.running()}
              isSignedIn={isSignedIn}
              onVote={handleVote}
              summary={votes.value}
            />

            {videoControls.button}

            {Show({
              children: (
                <Button
                  onClick={() => modals.openPlaylistModal(postId)}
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
                  onClick={() => modals.openReportModal(postId)}
                  size="sm"
                  variant="ghost"
                >
                  <IconTriangleAlert size={15} />
                  Report
                </Button>
              ),
              when: canReportPost,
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
          {videoControls.collapsiblePanel}
        </section>

        {Show({
          children: () => {
            const nav = seriesNavigation();
            if (nav === null) return null;
            return (
              <section class={panelClass}>
                <div class={rowBetweenClass}>
                  <h2 class={sectionTitleClass}>Continue the sequence</h2>
                  {Show({
                    children: (seriesTitle) => (
                      <Link
                        class={accentLinkClass}
                        params={() => ({ seriesTitle: seriesTitle() })}
                        to={seriesRoute}
                      >
                        View series archive
                      </Link>
                    ),
                    when: () => match.data().post.animeTitle,
                  })}
                </div>
                {Show({
                  children: () => (
                    <div class={seriesNavGridClass}>
                      {nav.previous !== null ? (
                        <Link
                          class={seriesNavCardClass}
                          params={{ postId: Number(nav.previous.id) }}
                          to={postDetailRoute}
                        >
                          <span class={metaLabelClass}>
                            <IconChevronLeft size={12} /> Previous in sequence
                          </span>
                          <strong>{nav.previous.title}</strong>
                        </Link>
                      ) : (
                        <div />
                      )}
                      {nav.next !== null && (
                        <Link
                          class={seriesNavCardClass}
                          params={{ postId: Number(nav.next.id) }}
                          to={postDetailRoute}
                        >
                          <span class={metaLabelClass}>
                            Next in sequence <IconChevronRight size={12} />
                          </span>
                          <strong>{nav.next.title}</strong>
                        </Link>
                      )}
                    </div>
                  ),
                  fallback: (
                    <p class={metaLabelClass}>
                      {nav.reason ??
                        "No adjacent cuts sequenced in this series yet."}
                    </p>
                  ),
                  when: () => nav.previous !== null || nav.next !== null,
                })}
              </section>
            );
          },
          when: () => seriesNavigation() !== null,
        })}

        {Show({
          children: () => (
            <section class={panelClass}>
              <div class={rowBetweenClass}>
                <h2 class={sectionTitleClass}>More from this series</h2>
                {Show({
                  children: (seriesTitle) => (
                    <Link
                      class={accentLinkClass}
                      params={() => ({ seriesTitle: seriesTitle() })}
                      to={seriesRoute}
                    >
                      View archive
                    </Link>
                  ),
                  when: () => match.data().post.animeTitle,
                })}
              </div>
              <div class={moreSeriesGridClass}>
                {For({
                  children: (item) => (
                    <PostCard actions={relatedCardActions} post={item} />
                  ),
                  each: moreFromSeries,
                  key: (item) => Number(item.id),
                })}
              </div>
            </section>
          ),
          when: () => moreFromSeries().length > 0,
        })}

        <section class={panelClass}>
          <h2 class={sectionTitleClass}>
            <IconMessageSquare size={18} />
            {() => `Comments (${comments.value().length})`}
          </h2>

          {Show({
            children: (
              <form class={formStackClass} onSubmit={handleAddComment}>
                {newCommentMentionBox}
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
            fallback: Show({
              children: () => (
                <p class={metaLabelClass}>
                  You need to be{" "}
                  <Link
                    class={accentLinkClass}
                    search={{ redirect: `/posts/${postId}` }}
                    to={loginRoute}
                  >
                    logged in
                  </Link>{" "}
                  to write a comment.
                </p>
              ),
              when: () => !isSignedIn(),
            }),
            when: canMutate,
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
                              <UserAvatar
                                image={comment.userImage}
                                name={comment.userName}
                              />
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
                                  onClick={() => {
                                    const usernameByUserId = new Map(
                                      (comment.mentions ?? []).map((m) => [
                                        m.userId,
                                        m.username,
                                      ]),
                                    );
                                    commentDraft.send.StartEdit({
                                      commentId: comment.id,
                                      text: deTokenizeForEditing(
                                        comment.content,
                                        usernameByUserId,
                                      ),
                                    });
                                  }}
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
                                    deleteCommentId.send.Open({
                                      commentId: comment.id,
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
                            <CommentContent
                              content={comment.content}
                              mentions={comment.mentions ?? []}
                            />
                          ),
                          when: isEditing,
                        })}
                      </div>
                    );
                  },
                  each: comments.value,
                  key: (comment) => `${comment.id}:${comment.content}`,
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
                  children: (entry) => {
                    const diffItems = EDIT_FIELD_KEYS.flatMap(
                      ({ key: fieldKey, label }) => {
                        if (!(fieldKey in entry.payload)) {
                          return [];
                        }
                        const nextVal = entry.payload[fieldKey];
                        const prevVal = entry.previousPayload?.[fieldKey];
                        return [
                          {
                            after: formatDiffVal(nextVal),
                            before: formatDiffVal(prevVal),
                            key: fieldKey,
                            label,
                          },
                        ];
                      },
                    );
                    return (
                      <div class={subCardClass}>
                        <div class={rowBetweenClass}>
                          <span class={metaValueClass}>
                            Suggested by {entry.suggestedByName}
                            {entry.resolvedByName !== null
                              ? ` · decided by ${entry.resolvedByName}`
                              : ""}
                          </span>
                          <div class={actionsRowClass}>
                            {entry.status === "pending" &&
                              entry.approvals.length > 0 && (
                                <Badge tone="accent">
                                  {entry.approvals.length} approval
                                  {entry.approvals.length === 1 ? "" : "s"}
                                </Badge>
                              )}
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

                        {diffItems.length > 0 && (
                          <table class={diffTableClass}>
                            <thead>
                              <tr>
                                <th class={diffThClass}>Field</th>
                                <th class={diffThClass}>Before</th>
                                <th class={diffThClass}>Suggested</th>
                              </tr>
                            </thead>
                            <tbody>
                              {diffItems.map((diff) => (
                                <tr>
                                  <td class={diffTdClass}>{diff.label}</td>
                                  <td
                                    class={`${diffTdClass} ${diffBeforeClass}`}
                                  >
                                    {diff.before}
                                  </td>
                                  <td
                                    class={`${diffTdClass} ${diffAfterClass}`}
                                  >
                                    {diff.after}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}

                        {Show({
                          children: () => (
                            <div class={actionsRowClass}>
                              <Button
                                disabled={editReview.running}
                                onClick={() =>
                                  editReview.run({
                                    action: "approve",
                                    editId: entry.id,
                                    postId,
                                  })
                                }
                                size="xs"
                                variant="solid"
                              >
                                <IconCheck size={13} />
                                Approve
                              </Button>
                              <Button
                                disabled={editReview.running}
                                onClick={() =>
                                  rejectEditId.send.Open({ editId: entry.id })
                                }
                                size="xs"
                                variant="danger"
                              >
                                <IconX size={13} />
                                Reject
                              </Button>
                            </div>
                          ),
                          when: () =>
                            entry.status === "pending" && canReviewEdits(),
                        })}
                      </div>
                    );
                  },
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

            <div class={formTwoColClass}>
              <Field label="Volume #">
                <Input
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLInputElement) {
                      editModal.send.Patch({ volumeNumber: target.value });
                    }
                  }}
                  type="number"
                  value={() => editModal.value().volumeNumber}
                />
              </Field>
              <Field label="Chapter #">
                <Input
                  onInput={(event) => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLInputElement) {
                      editModal.send.Patch({ chapterNumber: target.value });
                    }
                  }}
                  type="number"
                  value={() => editModal.value().chapterNumber}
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

            {Show({
              children: () => (
                <div>
                  <span class={metaLabelClass}>Review changes</span>
                  {Show({
                    children: () => (
                      <table class={diffTableClass}>
                        <thead>
                          <tr>
                            <th class={diffThClass}>Field</th>
                            <th class={diffThClass}>Current</th>
                            <th class={diffThClass}>Suggested</th>
                          </tr>
                        </thead>
                        <tbody>
                          {For({
                            children: (row) => (
                              <tr>
                                <td class={diffTdClass}>{row.field}</td>
                                <td class={`${diffTdClass} ${diffBeforeClass}`}>
                                  {row.current}
                                </td>
                                <td class={`${diffTdClass} ${diffAfterClass}`}>
                                  {row.suggested}
                                </td>
                              </tr>
                            ),
                            each: suggestedDiffRows,
                            key: (row) => row.field,
                          })}
                        </tbody>
                      </table>
                    ),
                    fallback: (
                      <p class={metaLabelClass}>No fields changed yet.</p>
                    ),
                    when: () => suggestedDiffRows().length > 0,
                  })}
                </div>
              ),
              when: () => editModal.value().mode === "suggest",
            })}

            <div class={actionsRowClass}>
              <Button
                disabled={() =>
                  editModal.running() ||
                  (editModal.value().mode === "suggest" &&
                    suggestedDiffRows().length === 0)
                }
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

        <ConfirmationDialog
          confirmLabel="Delete comment"
          loading={comments.running}
          message="Are you sure you want to delete this comment? This action cannot be undone."
          onClose={() => deleteCommentId.send.Close()}
          onConfirm={() => {
            const targetId = deleteCommentId.value();
            if (targetId !== null) {
              comments.run({ action: "delete", commentId: targetId, postId });
            }
            deleteCommentId.send.Close();
          }}
          open={() => deleteCommentId.value() !== null}
          title="Delete comment"
        />

        <ConfirmationDialog
          confirmLabel="Reject suggestion"
          loading={editReview.running}
          message="Are you sure you want to reject this edit suggestion?"
          onClose={() => rejectEditId.send.Close()}
          onConfirm={() => {
            const targetId = rejectEditId.value();
            if (targetId !== null) {
              editReview.run({ action: "reject", editId: targetId, postId });
            }
            rejectEditId.send.Close();
          }}
          open={() => rejectEditId.value() !== null}
          title="Reject edit suggestion"
        />

        {videoControls.dialog}
        {modals.view}
      </div>
    );
  });

export default PostDetailPage;
