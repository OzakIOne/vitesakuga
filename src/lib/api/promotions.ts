import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { AppServerError } from "./error";

export const PromotionActivitySchema = Schema.Struct({
  comments: Schema.Number,
  likesReceived: Schema.Number,
  uploads: Schema.Number,
});

export const PromotionCandidateSchema = Schema.Struct({
  activity: PromotionActivitySchema,
  name: Schema.String,
  totalPoints: Schema.Number,
  userId: Schema.String,
});

export const PromotionQueueSchema = Schema.Array(PromotionCandidateSchema);

export const PromotionActionResultSchema = Schema.Struct({
  userId: Schema.String,
});

export const fetchPromotionQueue = ServerFn.make("fetchPromotionQueue", {
  error: AppServerError,
  payload: {},
  success: PromotionQueueSchema,
});

export const approvePromotion = ServerFn.make("approvePromotion", {
  error: AppServerError,
  payload: { userId: Schema.String },
  success: PromotionActionResultSchema,
});

export const rejectPromotion = ServerFn.make("rejectPromotion", {
  error: AppServerError,
  payload: { userId: Schema.String },
  success: PromotionActionResultSchema,
});
