// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role, text } from "sigil/test";
import { describe, expect } from "vitest";

import { acquireSceneDb, makeAppScene, seedPost, seedUser } from "./harness";

const setupMentionFixture = Effect.gen(function* () {
  const sceneDb = yield* acquireSceneDb();
  const author = yield* seedUser(sceneDb.db, {
    id: "e2e-test-user",
    name: "E2E Test User",
    username: "e2e_test_user",
  });
  const buddy = yield* seedUser(sceneDb.db, {
    id: "e2e-buddy-user",
    name: "E2E Buddy",
    username: "e2e_buddy",
  });
  const postId = yield* seedPost(sceneDb.db, {
    title: "Mentions Scene Post",
    userId: author.id,
  });
  return { author, buddy, postId, sceneDb };
});

describe("Comment mentions (Sigil Scene)", () => {
  it.effect("suggests users after typing @ and inserts the picked handle", () =>
    Effect.gen(function* () {
      const { author, postId, sceneDb } = yield* setupMentionFixture;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: {
          id: author.id,
          name: author.name,
          username: author.username,
        },
        url: `/posts/${postId}`,
      });

      const composer = role("textbox", { name: "Add a comment" });
      yield* scene.type(composer, "Nice timing @e2e_b");

      const listbox = role("listbox");
      yield* scene.expect(listbox).toBeVisible;
      const option = role("option", { name: /@e2e_buddy/ }).in(listbox);
      yield* scene.expect(option).toBeVisible;

      yield* scene.click(option);
      yield* scene.expect(composer).toHaveValue("Nice timing @e2e_buddy ");
      yield* scene.expect(listbox).toBeAbsent;
    }),
  );

  it.effect("closes the dropdown when the handle prefix is cleared", () =>
    Effect.gen(function* () {
      const { author, postId, sceneDb } = yield* setupMentionFixture;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: {
          id: author.id,
          name: author.name,
          username: author.username,
        },
        url: `/posts/${postId}`,
      });

      const composer = role("textbox", { name: "Add a comment" });
      yield* scene.type(composer, "@e2e_b");
      yield* scene.expect(role("listbox")).toBeVisible;

      yield* scene.type(composer, "No mention here");
      yield* scene.expect(role("listbox")).toBeAbsent;
    }),
  );

  it.effect(
    "renders a posted mention as a profile link and notifies the user",
    () =>
      Effect.gen(function* () {
        const { author, buddy, postId, sceneDb } = yield* setupMentionFixture;
        const { scene } = yield* makeAppScene({
          db: sceneDb,
          session: {
            id: author.id,
            name: author.name,
            username: author.username,
          },
          url: `/posts/${postId}`,
        });

        yield* scene.type(
          role("textbox", { name: "Add a comment" }),
          "Great cut @e2e_buddy!",
        );
        yield* scene.click(role("button", { name: "Post Comment" }));

        const mentionLink = role("link", { name: "@e2e_buddy" });
        yield* scene.expect(mentionLink).toBeVisible;
        yield* scene
          .expect(mentionLink)
          .toHaveAttribute("href", `/users/${buddy.id}`);

        const notifications = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("notifications")
            .select(["type", "userId"])
            .where("userId", "=", buddy.id)
            .execute(),
        );
        expect(notifications).toEqual([
          { type: "comment-mention", userId: buddy.id },
        ]);
      }),
  );

  it.effect(
    "renders an unknown handle as plain text without creating a notification",
    () =>
      Effect.gen(function* () {
        const { author, buddy, postId, sceneDb } = yield* setupMentionFixture;
        const { scene } = yield* makeAppScene({
          db: sceneDb,
          session: {
            id: author.id,
            name: author.name,
            username: author.username,
          },
          url: `/posts/${postId}`,
        });

        yield* scene.type(
          role("textbox", { name: "Add a comment" }),
          "Hello @ghost_animator!",
        );
        yield* scene.click(role("button", { name: "Post Comment" }));

        yield* scene.expect(text("Hello @ghost_animator!")).toBeVisible;
        yield* scene.expect(role("link", { name: "@ghost_animator" }))
          .toBeAbsent;

        const notifications = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("notifications")
            .select("id")
            .where("userId", "=", buddy.id)
            .execute(),
        );
        expect(notifications).toHaveLength(0);
      }),
  );
});
