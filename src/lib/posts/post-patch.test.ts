import { Effect, Layer } from "effect";
import { afterEach, describe, expect, it } from "vitest";

import { KyselyDB } from "../db/context";
import { makeServiceTestLayer } from "../db/test-utils";
import {
  applyPostPatchInTransaction,
  PostNotFoundForVersionError,
  PostVersionConflictError,
} from "./post-patch";

let closeContext: (() => Promise<void>) | undefined;

afterEach(async () => {
  await closeContext?.();
  closeContext = undefined;
});

const openContext = async () => {
  const context = await makeServiceTestLayer(Layer.empty);
  closeContext = context.close;
  await context.db
    .insertInto("user")
    .values({
      email: "patch@test.invalid",
      emailVerified: true,
      id: "user-1",
      name: "Patch User",
      username: "patch-user",
    })
    .execute();
  const post = await context.db
    .insertInto("posts")
    .values({
      description: "v1",
      thumbnailKey: "thumb.jpg",
      title: "Versioned",
      userId: "user-1",
      videoKey: null,
      videoMetadata: {},
    })
    .returningAll()
    .executeTakeFirstOrThrow();
  return { context, post };
};

describe("applyPostPatchInTransaction", () => {
  it("updates post fields and increments version on matching expectedVersion", async () => {
    const { context, post } = await openContext();

    const result = await context.runEffect(
      Effect.gen(function* () {
        const db = yield* KyselyDB;
        return yield* db.transaction((trx) =>
          applyPostPatchInTransaction(trx, {
            changes: { title: "Updated" },
            expectedVersion: post.version,
            ownerUserId: "user-1",
            postId: post.id,
          }),
        );
      }),
    );

    expect(result).toEqual({ postId: post.id, version: post.version + 1 });
  });

  it("fails with PostVersionConflictError carrying actualVersion when stale", async () => {
    const { context, post } = await openContext();

    const error = await context.runFailure(
      Effect.gen(function* () {
        const db = yield* KyselyDB;
        return yield* db.transaction((trx) =>
          applyPostPatchInTransaction(trx, {
            changes: { title: "Stale" },
            expectedVersion: post.version + 99,
            postId: post.id,
          }),
        );
      }),
    );

    expect(error).toBeInstanceOf(PostVersionConflictError);
    if (error instanceof PostVersionConflictError) {
      expect(error.actualVersion).toBe(post.version);
      expect(error.expectedVersion).toBe(post.version + 99);
    }
  });

  it("fails with PostNotFoundForVersionError when post does not exist", async () => {
    const { context } = await openContext();

    const error = await context.runFailure(
      Effect.gen(function* () {
        const db = yield* KyselyDB;
        return yield* db.transaction((trx) =>
          applyPostPatchInTransaction(trx, {
            changes: { title: "Missing" },
            expectedVersion: 1,
            postId: 999_999,
          }),
        );
      }),
    );

    expect(error).toBeInstanceOf(PostNotFoundForVersionError);
  });
});
