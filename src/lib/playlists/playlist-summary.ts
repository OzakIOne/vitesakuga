import { Effect } from "effect";

import type { EffectKysely } from "../db/effect-kysely";
import type { DB } from "../db/kysely";

export type PlaylistSummaryMeta = {
  readonly countMap: ReadonlyMap<number, number>;
  readonly thumbnailMap: ReadonlyMap<number, string | null>;
};

export type PublicPlaylistSummary = {
  readonly description: string | null;
  readonly id: number;
  readonly postCount: number;
  readonly thumbnailKey: string | null;
  readonly title: string;
};

export const fetchPlaylistSummaryMeta = Effect.fn(
  "playlists.fetchPlaylistSummaryMeta",
)(function* (
  db: EffectKysely<DB>,
  playlistIds: ReadonlyArray<number>,
): Effect.fn.Return<
  PlaylistSummaryMeta,
  import("../db/effect-kysely").SqlError
> {
  if (playlistIds.length === 0) {
    return { countMap: new Map(), thumbnailMap: new Map() };
  }

  const { postCounts, thumbnailRows } = yield* Effect.all(
    {
      postCounts: db.execute(
        db
          .selectFrom("playlist_posts")
          .innerJoin("posts", "posts.id", "playlist_posts.post_id")
          .select([
            "playlist_posts.playlist_id",
            db.fn.countAll<number>().as("count"),
          ])
          .where("playlist_posts.playlist_id", "in", playlistIds)
          .groupBy("playlist_posts.playlist_id"),
      ),
      thumbnailRows: db.execute(
        db
          .selectFrom("playlist_posts")
          .innerJoin("posts", "posts.id", "playlist_posts.post_id")
          .distinctOn("playlist_posts.playlist_id")
          .select(["playlist_posts.playlist_id", "posts.thumbnailKey"])
          .where("playlist_posts.playlist_id", "in", playlistIds)
          .where("posts.thumbnailKey", "is not", null)
          .orderBy("playlist_posts.playlist_id", "asc")
          .orderBy("playlist_posts.position", "asc"),
      ),
    },
    { concurrency: "unbounded" },
  );

  const countMap = new Map<number, number>();
  for (const row of postCounts) {
    countMap.set(row.playlist_id, Number(row.count));
  }

  const thumbnailMap = new Map<number, string | null>();
  for (const row of thumbnailRows) {
    thumbnailMap.set(row.playlist_id, row.thumbnailKey);
  }

  return { countMap, thumbnailMap };
});

export const fetchPublicPlaylistSummaries = Effect.fn(
  "playlists.fetchPublicPlaylistSummaries",
)(function* (
  db: EffectKysely<DB>,
  input: { readonly limit: number; readonly userId: string },
) {
  const playlists = yield* db.execute(
    db
      .selectFrom("playlists")
      .select(["description", "id", "title"])
      .where("user_id", "=", input.userId)
      .where("is_public", "=", true)
      .orderBy("created_at", "desc")
      .limit(input.limit),
  );

  if (playlists.length === 0) {
    const empty: ReadonlyArray<PublicPlaylistSummary> = [];
    return empty;
  }

  const { countMap, thumbnailMap } = yield* fetchPlaylistSummaryMeta(
    db,
    playlists.map((playlist) => playlist.id),
  );

  return playlists.map((playlist): PublicPlaylistSummary => ({
    description: playlist.description,
    id: playlist.id,
    postCount: countMap.get(playlist.id) ?? 0,
    thumbnailKey: thumbnailMap.get(playlist.id) ?? null,
    title: playlist.title,
  }));
});
