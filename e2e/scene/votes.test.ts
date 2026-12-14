// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role } from "sigil/test";
import { describe, expect } from "vitest";

import { acquireSceneDb, makeAppScene, seedPost, seedUser } from "./harness";

const setupPost = Effect.gen(function* () {
  const sceneDb = yield* acquireSceneDb();
  const user = yield* seedUser(sceneDb.db, {
    id: "e2e-test-user",
    name: "E2E Test User",
    username: "e2e_test_user",
  });
  const postId = yield* seedPost(sceneDb.db, {
    title: "Votes Scene Post",
    userId: user.id,
  });
  return { postId, sceneDb, user };
});

describe("Votes (Sigil Scene)", () => {
  it.effect("upvotes a post and persists the vote after reload", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { remount, scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      const likeButton = role("button", { name: "Like post" });
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "false");

      yield* scene.click(likeButton);
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "true");
      yield* scene.expect(likeButton).toHaveText(/1/);

      const rows = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("post_votes")
          .select("vote")
          .where("postId", "=", postId)
          .where("userId", "=", user.id)
          .execute(),
      );
      expect(rows).toEqual([{ vote: "like" }]);

      // Remounting the app at the same URL verifies DB persistence across reload.
      const reloaded = yield* remount(`/posts/${postId}`);
      yield* reloaded
        .expect(likeButton)
        .toHaveAttribute("aria-pressed", "true");
      yield* reloaded.expect(likeButton).toHaveText(/1/);
    }),
  );

  it.effect("switches a like to a dislike", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      const likeButton = role("button", { name: "Like post" });
      const dislikeButton = role("button", { name: "Dislike post" });

      yield* scene.click(likeButton);
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "true");

      yield* scene.click(dislikeButton);
      yield* scene
        .expect(dislikeButton)
        .toHaveAttribute("aria-pressed", "true");
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "false");
      yield* scene.expect(dislikeButton).toHaveText(/1/);

      const rows = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("post_votes")
          .select("vote")
          .where("postId", "=", postId)
          .where("userId", "=", user.id)
          .execute(),
      );
      expect(rows).toEqual([{ vote: "dislike" }]);
    }),
  );

  it.effect("removes the vote when clicking the active vote again", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      const likeButton = role("button", { name: "Like post" });

      yield* scene.click(likeButton);
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "true");

      yield* scene.click(likeButton);
      yield* scene.expect(likeButton).toHaveAttribute("aria-pressed", "false");
      yield* scene.expect(likeButton).toHaveText(/0/);

      const rows = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("post_votes")
          .select("vote")
          .where("postId", "=", postId)
          .where("userId", "=", user.id)
          .execute(),
      );
      expect(rows).toEqual([]);
    }),
  );
});
