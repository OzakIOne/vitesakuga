import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { RoleSchema } from "../auth/roles";
import { AppServerError } from "./error";

export const ModerationReportRowSchema = Schema.Struct({
  createdAt: Schema.String,
  postId: Schema.Number,
  postTitle: Schema.String,
  reason: Schema.String,
  reporterName: Schema.String,
});

export const ModerationPendingEditRowSchema = Schema.Struct({
  approvals: Schema.Number,
  createdAt: Schema.String,
  editId: Schema.Number,
  postId: Schema.Number,
  postTitle: Schema.String,
  suggestedByName: Schema.String,
});

export const ModerationOverviewSchema = Schema.Struct({
  pendingEdits: Schema.Array(ModerationPendingEditRowSchema),
  reports: Schema.Array(ModerationReportRowSchema),
});

export const ModerationEventKindSchema = Schema.Literals([
  "role-changed",
  "suspended",
  "unsuspended",
]);

export const AccountModerationEventSchema = Schema.Struct({
  actorName: Schema.NullOr(Schema.String),
  actorUserId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  id: Schema.Number,
  kind: ModerationEventKindSchema,
  newRole: Schema.NullOr(RoleSchema),
  previousRole: Schema.NullOr(RoleSchema),
  reason: Schema.NullOr(Schema.String),
  targetName: Schema.NullOr(Schema.String),
  targetUserId: Schema.NullOr(Schema.String),
});

export const AccountModerationEventsSchema = Schema.Array(
  AccountModerationEventSchema,
);

export const ModerationUserActionResultSchema = Schema.Struct({
  userId: Schema.String,
});

export const fetchModerationOverview = ServerFn.make(
  "fetchModerationOverview",
  {
    error: AppServerError,
    payload: {},
    success: ModerationOverviewSchema,
  },
);

export const fetchAccountModerationEvents = ServerFn.make(
  "fetchAccountModerationEvents",
  {
    error: AppServerError,
    payload: { targetUserId: Schema.optional(Schema.String) },
    success: AccountModerationEventsSchema,
  },
);

export const suspendUser = ServerFn.make("suspendUser", {
  error: AppServerError,
  payload: {
    reason: Schema.String.pipe(
      Schema.check(Schema.isMinLength(3)),
      Schema.check(Schema.isMaxLength(500)),
    ),
    userId: Schema.String,
  },
  success: ModerationUserActionResultSchema,
});

export const unsuspendUser = ServerFn.make("unsuspendUser", {
  error: AppServerError,
  payload: { userId: Schema.String },
  success: ModerationUserActionResultSchema,
});

export const assignUserRole = ServerFn.make("assignUserRole", {
  error: AppServerError,
  payload: {
    reason: Schema.optional(
      Schema.String.pipe(Schema.check(Schema.isMaxLength(500))),
    ),
    role: Schema.String,
    userId: Schema.String,
  },
  success: ModerationUserActionResultSchema,
});
