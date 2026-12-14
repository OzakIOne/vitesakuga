import { Schema } from "effect";

/**
 * The user ranks, from the lowest to the highest authority.
 *
 * The rank is stored on `user.role` and derived from community activity
 * (points ledger) plus staff decisions; see the permission/points plan.
 * Authorization decides through permissions in `src/lib/auth/policy.ts`,
 * never by comparing these labels.
 */
export const RoleSchema = Schema.Literals([
  "novice",
  "uploader",
  "moderator",
  "admin",
]);

export type Role = typeof RoleSchema.Type;
