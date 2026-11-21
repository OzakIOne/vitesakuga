import { Effect, Option, Schema } from "effect";
import { sql } from "kysely";

import { clientSafeAnnotations } from "../client-safe-error";
import type { EffectTransaction, SqlError } from "../db/effect-kysely";
import type { DB } from "../db/kysely";

export type UpdatePostWithVersionInput = {
  readonly changes: {
    readonly animeTitle?: string | null;
    readonly chapterNumber?: number | null;
    readonly description?: string;
    readonly episodeNumber?: number | null;
    readonly relatedPostId?: number | null;
    readonly seasonNumber?: number | null;
    readonly source?: string | null;
    readonly sourceType?: "movie" | "tv_series" | null;
    readonly title?: string;
    readonly videoKey?: string;
    readonly volumeNumber?: number | null;
  };
  readonly expectedVersion: number;
  readonly ownerUserId?: string;
  readonly postId: number;
};

export type PostVersionResult = {
  readonly postId: number;
  readonly version: number;
};

export class PostVersionConflictError extends Schema.TaggedError<PostVersionConflictError>()(
  "PostVersionConflictError",
  {
    actualVersion: Schema.Number,
    expectedVersion: Schema.Number,
    message: Schema.String,
    postId: Schema.Number,
  },
  clientSafeAnnotations,
) {}

export class PostNotFoundForVersionError extends Schema.TaggedError<PostNotFoundForVersionError>()(
  "PostNotFoundForVersionError",
  { message: Schema.String, postId: Schema.Number },
) {}

export type PostPatchError =
  | PostNotFoundForVersionError
  | PostVersionConflictError
  | SqlError;

export const applyPostPatchInTransaction = (
  trx: EffectTransaction<DB>,
  input: UpdatePostWithVersionInput,
): Effect.Effect<PostVersionResult, PostPatchError> =>
  Effect.gen(function* () {
    const updated = yield* trx.executeTakeFirstOption(
      trx
        .updateTable("posts")
        .set({
          ...input.changes,
          version: sql<number>`"version" + 1`,
        })
        .where("id", "=", input.postId)
        .$if(input.ownerUserId !== undefined, (query) =>
          // SAFETY: Kysely's $if callback does not preserve the preceding undefined guard in its generic query type.
          query.where("userId", "=", input.ownerUserId as string),
        )
        .where("version", "=", input.expectedVersion)
        .returning(["id", "version"]),
    );
    if (Option.isSome(updated)) {
      return { postId: updated.value.id, version: updated.value.version };
    }
    const current = yield* trx.executeTakeFirstOption(
      trx
        .selectFrom("posts")
        .select(["id", "version"])
        .where("id", "=", input.postId),
    );
    if (Option.isNone(current)) {
      return yield* new PostNotFoundForVersionError({
        message: `Post ${input.postId} was not found`,
        postId: input.postId,
      });
    }
    return yield* new PostVersionConflictError({
      actualVersion: current.value.version,
      expectedVersion: input.expectedVersion,
      message: `Post ${input.postId} changed while it was being edited`,
      postId: input.postId,
    });
  });
