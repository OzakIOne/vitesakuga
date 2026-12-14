import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  json,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { Schema, SchemaGetter } from "effect";

import { type Role, RoleSchema } from "../../auth/roles";
import { PostId } from "../../ids";
import type { MediaOperationResult } from "../../lifecycle/operation-results";
import type { PointAction } from "../../points/points.config";
import type {
  PostEditPayload,
  PostEditPreviousPayload,
} from "../../post-edits/post-edits.schema";
import type { VideoMetadata } from "../../posts/posts.schema";
import { sanitize } from "../../sanitize";
import type {
  SavedSearchDateRange,
  SavedSearchSortBy,
} from "../../saved-searches/saved-searches.schema";
import { sqlLiteralList, user } from "./auth.schema";
import type { PostReportReason, PostSource, PostVote } from "./sakuga.utils";

export const tags = pgTable("tags", {
  createdAt: timestamp().defaultNow().notNull(),
  id: serial("id").primaryKey(),
  name: text().notNull().unique(),
});

// Post-Tags junction table - use integer to match serial
export const postTags = pgTable(
  "post_tags",
  {
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    tagId: integer()
      .references(() => tags.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.tagId] }),
    index("post_tags_tag_id_idx").on(t.tagId),
  ],
);

// Explicit opt-in preferences for the "new from followed tags" discovery
// view. The feed remains chronological unless a user chooses a discovery
// view; following a tag never changes the default feed.
export const tagFollows = pgTable(
  "tag_follows",
  {
    createdAt: timestamp().defaultNow().notNull(),
    tagId: integer()
      .references(() => tags.id, { onDelete: "cascade" })
      .notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.tagId] }),
    index("tag_follows_user_idx").on(t.userId, t.createdAt),
  ],
);

export const posts = pgTable(
  "posts",
  {
    animeTitle: text(),
    chapterNumber: integer(),
    createdAt: timestamp().defaultNow().notNull(),
    description: text().notNull(),
    episodeNumber: integer(),
    id: serial("id").primaryKey(),
    relatedPostId: integer(),
    seasonNumber: integer(),
    source: text(),
    sourceType: text().$type<PostSource>(),
    thumbnailKey: text().notNull(),
    title: text().notNull(),
    userId: text()
      .references(() => user.id)
      .notNull(),
    version: integer().notNull().default(0),
    videoKey: text(),
    videoMetadata: json()
      .$type<VideoMetadata>()
      .notNull()
      .default(sql`'{}'`),
    volumeNumber: integer(),
  },
  (t) => [
    index("posts_created_at_idx").on(t.createdAt),
    index("posts_user_created_at_idx").on(t.userId, t.createdAt),
  ],
);

// One row per attached image; `position` orders them for display. Position
// zero is also copied to posts.thumbnailKey for cards and playlists.
export const postImages = pgTable(
  "post_images",
  {
    createdAt: timestamp().defaultNow().notNull(),
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    position: integer().notNull().default(0),
    storageKey: text().notNull(),
    width: integer(),
    height: integer(),
  },
  (t) => [index("post_images_post_id_position_idx").on(t.postId, t.position)],
);

export const postVotes = pgTable(
  "post_votes",
  {
    createdAt: timestamp().defaultNow().notNull(),
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
    vote: text().$type<PostVote>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_votes_user_created_at_idx").on(t.userId, t.createdAt),
  ],
);

export const postReports = pgTable(
  "post_reports",
  {
    createdAt: timestamp().defaultNow().notNull(),
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    reason: text().$type<PostReportReason>().notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.postId, t.userId] }),
    index("post_reports_created_at_idx").on(t.createdAt),
  ],
);

export const playlists = pgTable(
  "playlists",
  {
    created_at: timestamp().defaultNow().notNull(),
    description: text(),
    id: serial("id").primaryKey(),
    is_public: boolean().notNull().default(false),
    title: text().notNull(),
    updated_at: timestamp().defaultNow().notNull(),
    user_id: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    index("playlists_user_created_at_idx").on(t.user_id, t.created_at),
    index("playlists_public_created_at_idx").on(t.is_public, t.created_at),
  ],
);

// A private, named snapshot of the post-search parameters owned by one user.
// Keeping the filters in typed columns makes saved searches easy to query and
// leaves room for adding fields without exposing arbitrary JSON to the client.
export const savedSearches = pgTable(
  "saved_searches",
  {
    created_at: timestamp().defaultNow().notNull(),
    date_range: text().$type<SavedSearchDateRange>().notNull(),
    id: serial("id").primaryKey(),
    name: text().notNull(),
    q: text().notNull(),
    sort_by: text().$type<SavedSearchSortBy>().notNull(),
    tags: json().$type<string[]>().notNull(),
    user_id: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [uniqueIndex("saved_searches_user_name_unique").on(t.user_id, t.name)],
);

export const playlistPosts = pgTable(
  "playlist_posts",
  {
    playlist_id: integer()
      .references(() => playlists.id, { onDelete: "cascade" })
      .notNull(),
    post_id: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    position: integer().notNull().default(0),
    created_at: timestamp().defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("unique_playlist_post").on(table.playlist_id, table.post_id),
    index("playlist_posts_post_idx").on(table.post_id),
    index("playlist_posts_playlist_position_idx").on(
      table.playlist_id,
      table.position,
    ),
  ],
);

export const comments = pgTable(
  "comments",
  {
    content: text().notNull(),
    createdAt: timestamp().defaultNow().notNull(),
    id: serial("id").primaryKey(),
    postId: bigint({ mode: "number" })
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    userId: text()
      .references(() => user.id)
      .notNull(),
  },
  (t) => [index("comments_post_created_at_idx").on(t.postId, t.createdAt)],
);

// @mentions resolved in comment content (src/lib/mentions). One row per
// (comment, mentioned user); notifications for new mentions are written
// alongside these rows by CommentsService. The mention stays attached to the
// user id, so a later username change never breaks an old comment.
export const commentMentions = pgTable(
  "comment_mentions",
  {
    commentId: integer()
      .references(() => comments.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp().defaultNow().notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.commentId, t.userId] }),
    index("comment_mentions_user_idx").on(t.userId),
  ],
);

// Append-only points history (src/lib/points). One row per earning event;
// totals and daily caps are derived by aggregation. The unique index makes
// each (user, action, resource, actor) combination earn points only once,
// so remove-and-relike cycles cannot farm likes.
export const pointsLedger = pgTable(
  "points_ledger",
  {
    // Who triggered the event (voter, commenter…); null when the event has
    // no external actor. Like awards record the voter here.
    action: text().$type<PointAction>().notNull(),
    actorId: text(),
    createdAt: timestamp().defaultNow().notNull(),
    id: serial("id").primaryKey(),
    points: integer().notNull(),
    refId: integer(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    uniqueIndex("points_ledger_earning_unique").on(
      t.userId,
      t.action,
      t.refId,
      t.actorId,
    ),
  ],
);

// Comments are written at high volume and each resolved mention fans out
// into a `comment_mentions` row plus a notification, so unbounded content is
// a storage/notification spam amplifier (security audit M2).
export const MAX_COMMENT_LENGTH = 2000;

const commentContent = Schema.String.pipe(
  Schema.decode({
    decode: SchemaGetter.transform((val) => sanitize(val)),
    encode: SchemaGetter.transform((val) => val),
  }),
  Schema.check(
    Schema.isMaxLength(MAX_COMMENT_LENGTH, {
      message: `Comments must not exceed ${MAX_COMMENT_LENGTH} characters`,
    }),
  ),
);

// Comment insert input. No userId here: it is derived from the authenticated
// session server-side (see CommentsService.add); trusting a client-sent userId
// would let any caller impersonate another user.
export const commentInsertSchema = Schema.Struct({
  content: commentContent,
  postId: PostId,
});

// Comment edit input. Ownership is checked server-side (CommentsService.update).
export const commentUpdateSchema = Schema.Struct({
  commentId: Schema.Number,
  content: commentContent,
});

// Audit row for each novice → uploader decision (src/lib/promotions). The
// review queue itself is derived live from points + account age; this table
// records what staff decided and when, and keeps rejected candidates out of
// the queue until they earn more points than the snapshot taken at rejection.
export const promotionReviews = pgTable(
  "promotion_reviews",
  {
    createdAt: timestamp().defaultNow().notNull(),
    id: serial().primaryKey(),
    pointsAtReview: integer().notNull(),
    reviewedBy: text(),
    status: text().$type<"approved" | "rejected">().notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    index("promotion_reviews_user_created_at_idx").on(t.userId, t.createdAt),
  ],
);

const ROLE_CHANGED_KIND = "role-changed" as const;
const ROLE_CHANGED_SQL = sqlLiteralList([ROLE_CHANGED_KIND]);

const MODERATION_EVENT_KINDS = [
  ROLE_CHANGED_KIND,
  "suspended",
  "unsuspended",
] as const;

export const ModerationEventKindSchema = Schema.Literals(
  MODERATION_EVENT_KINDS,
);

export type ModerationEventKind = typeof ModerationEventKindSchema.Type;

export const accountModerationEvents = pgTable(
  "account_moderation_events",
  {
    actorUserId: text().references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    id: serial().primaryKey(),
    kind: text().$type<typeof ModerationEventKindSchema.Type>().notNull(),
    newRole: text().$type<Role>(),
    previousRole: text().$type<Role>(),
    reason: text(),
    targetUserId: text().references(() => user.id, { onDelete: "set null" }),
  },
  (table) => [
    check(
      "account_moderation_events_kind_check",
      sql`"kind" IN (${sqlLiteralList(ModerationEventKindSchema.literals)})`,
    ),
    check(
      "account_moderation_events_previous_role_check",
      sql`"previousRole" IS NULL OR "previousRole" IN (${sqlLiteralList(RoleSchema.literals)})`,
    ),
    check(
      "account_moderation_events_new_role_check",
      sql`"newRole" IS NULL OR "newRole" IN (${sqlLiteralList(RoleSchema.literals)})`,
    ),
    check(
      "account_moderation_events_role_shape_check",
      sql`("kind" = ${ROLE_CHANGED_SQL} AND "previousRole" IS NOT NULL AND "newRole" IS NOT NULL) OR ("kind" <> ${ROLE_CHANGED_SQL} AND "previousRole" IS NULL AND "newRole" IS NULL)`,
    ),
    index("account_moderation_events_target_created_at_idx").on(
      table.targetUserId,
      table.createdAt,
    ),
  ],
);

// In-app notification inbox (src/lib/notifications). Rows are created
// server-side by business events (promotion approved/rejected…); clients
// fetch on load / after actions and flip readAt when the inbox is opened.
export const notifications = pgTable(
  "notifications",
  {
    createdAt: timestamp().defaultNow().notNull(),
    id: serial().primaryKey(),
    // Post the notification points at (a mentioned user lands on the comment
    // thread); null for notification types that have no deep link.
    postId: integer(),
    readAt: timestamp(),
    type: text()
      .$type<
        | "comment-mention"
        | "edit-suggestion-applied"
        | "edit-suggestion-approved"
        | "edit-suggestion-rejected"
        | "promotion-approved"
        | "promotion-rejected"
      >()
      .notNull(),
    userId: text()
      .references(() => user.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

// Wiki-style edit suggestions on other users' posts (src/lib/post-edits).
// `payload` holds the proposed field changes as a JSON string. A suggestion
// applies when a moderator/admin decides so, or after two distinct uploader
// approvals; the row then doubles as the applied-change history entry.
export const postEdits = pgTable(
  "post_edits",
  {
    basePostVersion: integer().notNull().default(0),
    createdAt: timestamp().defaultNow().notNull(),
    id: serial().primaryKey(),
    payload: json().$type<PostEditPayload>().notNull(),
    previous_payload: json().$type<PostEditPreviousPayload>().notNull(),
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    resolvedAt: timestamp(),
    resolvedBy: text().references(() => user.id, { onDelete: "set null" }),
    status: text().$type<"approved" | "pending" | "rejected">().notNull(),
    suggestedBy: text()
      .references(() => user.id)
      .notNull(),
  },
  (t) => [
    index("post_edits_post_created_at_idx").on(t.postId, t.createdAt),
    index("post_edits_status_created_at_idx").on(t.status, t.createdAt),
  ],
);

// One row per uploader backing a pending suggestion; two distinct rows (or
// one staff/owner decision) make it apply. The suggester can never appear
// here.
export const postEditApprovals = pgTable(
  "post_edit_approvals",
  {
    createdAt: timestamp().defaultNow().notNull(),
    editId: integer()
      .references(() => postEdits.id, { onDelete: "cascade" })
      .notNull(),
    userId: text()
      .references(() => user.id)
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.editId, t.userId] })],
);

// History of video replacements (src/lib/videos). Replacing a post's video
// keeps its id, author, likes and comments; the old object key moves here so
// staff can roll back. Rows are purged after RETENTION_DAYS without an
// open report on their post.
export const videoRevisions = pgTable(
  "video_revisions",
  {
    createdAt: timestamp().defaultNow().notNull(),
    id: serial().primaryKey(),
    postId: integer()
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    replacedBy: text()
      .references(() => user.id)
      .notNull(),
    // Media metadata of the archived video at replacement time.
    videoKey: text().notNull(),
    videoMetadata: json().$type<VideoMetadata>().notNull(),
  },
  (t) => [index("video_revisions_post_idx").on(t.postId)],
);

// Durable coordination for media writes. Operation keys are scoped to the
// authenticated user; requestFingerprint is a server-computed canonical
// request identity, never a raw payload. Rows are intentionally retained so a
// retry can replay the original result after a response loss.
export type MediaOperationKind =
  | "post-create"
  | "post-update"
  | "video-replace"
  | "video-restore"
  | "edit-propose"
  | "edit-apply";

export type MediaOperationStatus =
  | "in-progress"
  | "completed"
  | "conflict"
  | "failed"
  | "unknown";

export type MediaObjectKind = "video" | "image" | "thumbnail";

export type MediaObjectState =
  | "reserved"
  | "preparing"
  | "ready"
  | "unknown"
  | "deleting"
  | "deleted";

export const mediaOperations = pgTable(
  "media_operations",
  {
    completedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    failureCode: text(),
    fence: integer().notNull().default(1),
    id: text().primaryKey(),
    kind: text().$type<MediaOperationKind>().notNull(),
    operationKey: text().notNull(),
    requestFingerprint: text().notNull(),
    result: json().$type<MediaOperationResult | null>(),
    status: text()
      .$type<MediaOperationStatus>()
      .notNull()
      .default("in-progress"),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    userId: text()
      .references(() => user.id)
      .notNull(),
  },
  (t) => [
    check(
      "media_operations_status_check",
      sql`"status" IN ('in-progress', 'completed', 'conflict', 'failed', 'unknown')`,
    ),
    check("media_operations_fence_check", sql`"fence" > 0`),
    uniqueIndex("media_operations_user_key_unique").on(
      t.userId,
      t.operationKey,
    ),
    index("media_operations_status_updated_idx").on(t.status, t.updatedAt),
    index("media_operations_user_idx").on(t.userId, t.createdAt),
  ],
);

// Object tombstones are never deleted. In particular, this table deliberately
// has no cascading foreign keys: account anonymisation must not erase the
// durable evidence that a physical key is permanently unavailable.
export const mediaObjects = pgTable(
  "media_objects",
  {
    contentLength: integer().notNull(),
    contentType: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    deletingCommittedAt: timestamp({ withTimezone: true }),
    fence: integer().notNull(),
    fingerprint: text().notNull(),
    key: text().primaryKey(),
    kind: text().$type<MediaObjectKind>().notNull(),
    operationId: text()
      .references(() => mediaOperations.id)
      .notNull(),
    state: text().$type<MediaObjectState>().notNull().default("reserved"),
    updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    userId: text()
      .references(() => user.id)
      .notNull(),
  },
  (t) => [
    check(
      "media_objects_kind_check",
      sql`"kind" IN ('video', 'image', 'thumbnail')`,
    ),
    check(
      "media_objects_state_check",
      sql`"state" IN ('reserved', 'preparing', 'ready', 'unknown', 'deleting', 'deleted')`,
    ),
    check("media_objects_fence_check", sql`"fence" > 0`),
    check("media_objects_content_length_check", sql`"contentLength" >= 0`),
    index("media_objects_operation_idx").on(t.operationId),
    index("media_objects_state_updated_idx").on(t.state, t.updatedAt),
    index("media_objects_user_idx").on(t.userId, t.createdAt),
  ],
);
