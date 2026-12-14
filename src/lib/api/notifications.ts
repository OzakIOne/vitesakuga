import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { AppServerError } from "./error";

export const NotificationTypeSchema = Schema.Literals([
  "comment-mention",
  "edit-suggestion-applied",
  "edit-suggestion-approved",
  "edit-suggestion-rejected",
  "promotion-approved",
  "promotion-rejected",
]);

export const NotificationRowSchema = Schema.Struct({
  createdAt: Schema.String,
  id: Schema.Number,
  postId: Schema.NullOr(Schema.Number),
  readAt: Schema.NullOr(Schema.String),
  type: NotificationTypeSchema,
});

export const NotificationsResultSchema = Schema.Array(NotificationRowSchema);

export const fetchNotifications = ServerFn.make("fetchNotifications", {
  error: AppServerError,
  payload: {},
  success: NotificationsResultSchema,
});

export const markAllNotificationsRead = ServerFn.make(
  "markAllNotificationsRead",
  {
    error: AppServerError,
    payload: {},
    success: Schema.Void,
  },
);

export const markNotificationRead = ServerFn.make("markNotificationRead", {
  error: AppServerError,
  payload: { notificationId: Schema.Number },
  success: Schema.Void,
});
