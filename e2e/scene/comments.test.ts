// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role, text } from "sigil/test";
import { describe } from "vitest";

import { acquireSceneDb, makeAppScene, seedPost, seedUser } from "./harness";

const setupPost = Effect.gen(function* () {
  const sceneDb = yield* acquireSceneDb();
  const user = yield* seedUser(sceneDb.db, {
    id: "e2e-test-user",
    name: "E2E Test User",
    username: "e2e_test_user",
  });
  const postId = yield* seedPost(sceneDb.db, {
    title: "Comments Scene Post",
    userId: user.id,
  });
  return { postId, sceneDb, user };
});

describe("Comments (Sigil Scene)", () => {
  it.effect("posts a comment and clears the draft", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      const composer = role("textbox", { name: "Add a comment" });
      yield* scene.type(composer, "Great smear frame on the turnaround.");
      yield* scene.click(role("button", { name: "Post Comment" }));

      yield* scene.expect(text("Great smear frame on the turnaround."))
        .toBeVisible;
      yield* scene.expect(composer).toHaveValue("");
    }),
  );

  it.effect("keeps the draft across page reloads", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { remount, scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      const composer = role("textbox", { name: "Add a comment" });
      yield* scene.type(composer, "Draft saved before reload");

      const reloaded = yield* remount(`/posts/${postId}`);
      yield* reloaded
        .expect(role("textbox", { name: "Add a comment" }))
        .toHaveValue("Draft saved before reload");
    }),
  );

  it.effect("edits an own comment", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      yield* scene.type(
        role("textbox", { name: "Add a comment" }),
        "Original comment body",
      );
      yield* scene.click(role("button", { name: "Post Comment" }));
      yield* scene.expect(text("Original comment body")).toBeVisible;

      yield* scene.click(role("button", { name: "Edit comment" }));
      yield* scene.type(
        role("textbox", { name: "Edit comment text" }),
        "Updated comment body",
      );
      yield* scene.click(role("button", { name: "Save" }));

      yield* scene.expect(text("Updated comment body")).toBeVisible;
      yield* scene.expect(text("Original comment body")).toBeAbsent;
    }),
  );

  it.effect("deletes an own comment after confirmation", () =>
    Effect.gen(function* () {
      const { postId, sceneDb, user } = yield* setupPost;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postId}`,
      });

      yield* scene.type(
        role("textbox", { name: "Add a comment" }),
        "Comment to be deleted",
      );
      yield* scene.click(role("button", { name: "Post Comment" }));
      yield* scene.expect(text("Comment to be deleted")).toBeVisible;

      yield* scene.click(role("button", { name: "Delete comment" }));
      const dialog = role("alertdialog");
      yield* scene.expect(dialog).toBeVisible;
      yield* scene.click(role("button", { name: "Delete comment" }).in(dialog));

      yield* scene.expect(text("Comment to be deleted")).toBeAbsent;
    }),
  );

  it.effect("links the commenter name to their profile", () =>
    Effect.gen(function* () {
      const sceneDb = yield* acquireSceneDb();
      const uploader = yield* seedUser(sceneDb.db, {
        id: "post-uploader",
        name: "Post Uploader",
        username: "post_uploader",
      });
      const commenter = yield* seedUser(sceneDb.db, {
        id: "e2e-test-user",
        name: "E2E Test User",
        username: "e2e_test_user",
      });
      const postId = yield* seedPost(sceneDb.db, {
        title: "Comments Scene Post",
        userId: uploader.id,
      });
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: {
          id: commenter.id,
          name: commenter.name,
          username: commenter.username,
        },
        url: `/posts/${postId}`,
      });

      yield* scene.type(
        role("textbox", { name: "Add a comment" }),
        "Checking profile link",
      );
      yield* scene.click(role("button", { name: "Post Comment" }));
      yield* scene.expect(text("Checking profile link")).toBeVisible;

      yield* scene.click(
        role("link", { name: commenter.name }).in(role("main")),
      );
      yield* scene.expectUrl(`/users/${commenter.id}`);
    }),
  );
});
