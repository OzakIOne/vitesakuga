// @vitest-environment happy-dom
import { it } from "@effect/vitest";
import { Effect } from "effect";
import { role, text } from "sigil/test";
import { describe, expect } from "vitest";

import {
  acquireSceneDb,
  makeAppScene,
  seedPlaylist,
  seedPost,
  seedUser,
} from "./harness";

const setupPlaylistFixture = Effect.gen(function* () {
  const sceneDb = yield* acquireSceneDb();
  const user = yield* seedUser(sceneDb.db, {
    id: "e2e-test-user",
    name: "E2E Test User",
    username: "e2e_test_user",
  });
  const post1 = yield* seedPost(sceneDb.db, {
    title: "Playlist Post Alpha",
    userId: user.id,
  });
  const post2 = yield* seedPost(sceneDb.db, {
    title: "Playlist Post Beta",
    userId: user.id,
  });
  const post3 = yield* seedPost(sceneDb.db, {
    title: "Playlist Post Gamma",
    userId: user.id,
  });
  const playlistId = yield* seedPlaylist(sceneDb.db, {
    title: "Key Animation Study",
    userId: user.id,
  });
  return { playlistId, postIds: [post1, post2, post3] as const, sceneDb, user };
});

describe("Playlists UI (Sigil Scene)", () => {
  it.effect("adds a post to a playlist from its detail page", () =>
    Effect.gen(function* () {
      const { playlistId, postIds, sceneDb, user } =
        yield* setupPlaylistFixture;
      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/posts/${postIds[0]}`,
      });

      yield* scene.click(role("button", { name: "Playlist" }));
      const dialog = role("dialog");
      yield* scene.expect(dialog).toBeVisible;
      yield* scene.click(
        role("checkbox", { name: /Key Animation Study/i }).in(dialog),
      );

      const rows = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("playlist_posts")
          .select(["playlist_id", "post_id"])
          .where("playlist_id", "=", playlistId)
          .execute(),
      );
      expect(rows).toEqual([{ playlist_id: playlistId, post_id: postIds[0] }]);
    }),
  );

  it.effect("reorders posts and persists order in the database", () =>
    Effect.gen(function* () {
      const { playlistId, postIds, sceneDb, user } =
        yield* setupPlaylistFixture;

      yield* Effect.promise(() =>
        sceneDb.db
          .insertInto("playlist_posts")
          .values([
            { playlist_id: playlistId, position: 0, post_id: postIds[0] },
            { playlist_id: playlistId, position: 1, post_id: postIds[1] },
            { playlist_id: playlistId, position: 2, post_id: postIds[2] },
          ])
          .execute(),
      );

      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/account/playlists/${playlistId}`,
      });

      yield* scene.expect(text("Playlist Post Alpha")).toBeVisible;
      yield* scene.click(
        role("button", { name: `Move post ${postIds[0]} down` }),
      );

      const ordered = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("playlist_posts")
          .select(["post_id", "position"])
          .where("playlist_id", "=", playlistId)
          .orderBy("position", "asc")
          .execute(),
      );
      expect(ordered.map((r) => r.post_id)).toEqual([
        postIds[1],
        postIds[0],
        postIds[2],
      ]);
    }),
  );

  it.effect("bulk removes selected posts from a playlist", () =>
    Effect.gen(function* () {
      const { playlistId, postIds, sceneDb, user } =
        yield* setupPlaylistFixture;

      yield* Effect.promise(() =>
        sceneDb.db
          .insertInto("playlist_posts")
          .values([
            { playlist_id: playlistId, position: 0, post_id: postIds[0] },
            { playlist_id: playlistId, position: 1, post_id: postIds[1] },
            { playlist_id: playlistId, position: 2, post_id: postIds[2] },
          ])
          .execute(),
      );

      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/account/playlists/${playlistId}`,
      });

      yield* scene.click(
        role("checkbox", { name: `Select post ${postIds[0]}` }),
      );
      yield* scene.click(
        role("checkbox", { name: `Select post ${postIds[2]}` }),
      );
      yield* scene.click(role("button", { name: "Remove selected (2)" }));

      yield* scene.expect(text("Playlist Post Alpha")).toBeAbsent;
      yield* scene.expect(text("Playlist Post Gamma")).toBeAbsent;
      yield* scene.expect(text("Playlist Post Beta")).toBeVisible;

      const remaining = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("playlist_posts")
          .select("post_id")
          .where("playlist_id", "=", playlistId)
          .execute(),
      );
      expect(remaining.map((r) => r.post_id)).toEqual([postIds[1]]);
    }),
  );

  it.effect("deletes a playlist after confirmation", () =>
    Effect.gen(function* () {
      const { playlistId, sceneDb, user } = yield* setupPlaylistFixture;

      const { scene } = yield* makeAppScene({
        db: sceneDb,
        session: { id: user.id, name: user.name, username: user.username },
        url: `/account/playlists/${playlistId}`,
      });

      yield* scene.click(role("button", { name: "Delete playlist" }));
      const dialog = role("dialog");
      yield* scene.expect(dialog).toBeVisible;
      yield* scene.click(role("button", { name: "Delete" }).in(dialog));

      yield* scene.expectUrl("/account/playlists");

      const remaining = yield* Effect.promise(() =>
        sceneDb.db
          .selectFrom("playlists")
          .select("id")
          .where("id", "=", playlistId)
          .execute(),
      );
      expect(remaining).toHaveLength(0);
    }),
  );
});
