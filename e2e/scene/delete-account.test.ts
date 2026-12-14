// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { label, role, text } from "sigil/test";
import { describe, expect } from "vitest";

import { acquireSceneDb, makeAppScene, seedPost, seedUser } from "./harness";

const DELETED_USER_NAME = "Deleted user";
const CORRECT_PASSWORD = "Correct-Delete-Password-123!";

describe("Delete account (Sigil Scene)", () => {
  it.effect(
    "rejects a wrong password, then anonymizes instead of deleting while preserving comments and votes",
    () =>
      Effect.gen(function* () {
        const sceneDb = yield* acquireSceneDb();
        const user = yield* seedUser(sceneDb.db, {
          email: "e2e-delete@test.local",
          id: "e2e-test-user",
          name: "E2E Test User",
          password: CORRECT_PASSWORD,
          username: "e2e_test_user",
        });
        const postId = yield* seedPost(sceneDb.db, {
          title: "Delete Account Attribution Post",
          userId: user.id,
        });

        // Seed a comment and a like from the user to verify attribution survives.
        yield* Effect.promise(async () => {
          await sceneDb.db
            .insertInto("comments")
            .values({
              content: "Attribution survives account deletion",
              postId,
              userId: user.id,
            })
            .execute();
          await sceneDb.db
            .insertInto("post_votes")
            .values({
              postId,
              userId: user.id,
              vote: "like",
            })
            .execute();
        });

        const { remount, scene } = yield* makeAppScene({
          db: sceneDb,
          session: {
            email: user.email,
            id: user.id,
            name: user.name,
            username: user.username,
          },
          url: "/account",
        });

        yield* scene.expect(role("heading", { name: "Danger Zone" }))
          .toBeVisible;
        yield* scene.click(role("button", { name: "Delete Account" }));

        const dialog = role("dialog");
        yield* scene.expect(dialog).toBeVisible;

        const passwordField = label(/Enter your password to confirm/).in(
          dialog,
        );
        const submitBtn = role("button", { name: "Permanently Delete" }).in(
          dialog,
        );

        // Wrong password fails and leaves the account intact.
        yield* scene.type(passwordField, "Wrong-Password-999!");
        yield* scene
          .click(submitBtn)
          .pipe(scene.expectFailure(/Server function failed/));
        yield* scene.expect(text("Could Not Delete Account").in(dialog))
          .toBeVisible;

        const beforeRow = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("user")
            .select(["deletedAt", "name"])
            .where("id", "=", user.id)
            .executeTakeFirstOrThrow(),
        );
        expect(beforeRow.deletedAt).toBeNull();
        expect(beforeRow.name).toBe(user.name);

        // Correct password anonymizes the account and redirects home.
        yield* scene.type(passwordField, CORRECT_PASSWORD);
        yield* scene.click(submitBtn);
        yield* scene.expectUrl("/");

        const afterRow = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("user")
            .select(["deletedAt", "email", "name"])
            .where("id", "=", user.id)
            .executeTakeFirstOrThrow(),
        );
        expect(afterRow.deletedAt).not.toBeNull();
        expect(afterRow.name).toBe(DELETED_USER_NAME);
        expect(afterRow.email).toBe(`deleted-${user.id}@deleted.local`);

        const accounts = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("account")
            .select("id")
            .where("userId", "=", user.id)
            .execute(),
        );
        expect(accounts).toHaveLength(0);

        // Visiting the post shows both post and comment attributed to "Deleted user" and the like intact.
        const postScene = yield* remount(`/posts/${postId}`);
        yield* postScene.expect(text("Attribution survives account deletion"))
          .toBeVisible;
        yield* postScene
          .expect(role("link", { name: DELETED_USER_NAME }))
          .toHaveTexts([/Deleted user/, /Deleted user/]);
        yield* postScene
          .expect(role("button", { name: "Sign in to like this post" }))
          .toHaveText(/1/);
      }),
  );

  it.effect(
    "passwordless account requires typing DELETE, then anonymizes without a password",
    () =>
      Effect.gen(function* () {
        const sceneDb = yield* acquireSceneDb();
        // Deliberately no `password` -> no credential `account` row.
        const user = yield* seedUser(sceneDb.db, {
          email: "e2e-oauth@test.local",
          id: "e2e-oauth-user",
          name: "E2E OAuth User",
          username: "e2e_oauth_user",
        });

        const { scene } = yield* makeAppScene({
          db: sceneDb,
          session: {
            email: user.email,
            id: user.id,
            name: user.name,
            username: user.username,
          },
          url: "/account",
        });

        yield* scene.click(role("button", { name: "Delete Account" }));
        const dialog = role("dialog");
        yield* scene.expect(dialog).toBeVisible;

        const phraseInput = label(/Type "DELETE" to confirm/).in(dialog);
        const submitBtn = role("button", { name: "Permanently Delete" }).in(
          dialog,
        );

        yield* scene.expect(submitBtn).toBeDisabled;

        yield* scene.type(phraseInput, "delete");
        yield* scene.expect(submitBtn).toBeDisabled;

        yield* scene.type(phraseInput, "DELETE");
        yield* scene.expect(submitBtn).toBeEnabled;
        yield* scene.click(submitBtn);

        yield* scene.expectUrl("/");

        const afterRow = yield* Effect.promise(() =>
          sceneDb.db
            .selectFrom("user")
            .select(["deletedAt", "email", "name"])
            .where("id", "=", user.id)
            .executeTakeFirstOrThrow(),
        );
        expect(afterRow.deletedAt).not.toBeNull();
        expect(afterRow.name).toBe(DELETED_USER_NAME);
        expect(afterRow.email).toBe(`deleted-${user.id}@deleted.local`);
      }),
  );
});
