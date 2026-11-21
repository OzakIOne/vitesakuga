import { describe, expect, it } from "vitest";

import type { PlaylistDetailResult } from "./playlists.service";
import {
  parsePlaylistPostIds,
  projectPlaylistRows,
  selectedPostIdsFromSelection,
} from "./use-playlist-manager";

describe("parsePlaylistPostIds", () => {
  it("parses comma and whitespace separated positive integers and deduplicates", () => {
    expect(parsePlaylistPostIds("12, 45  12\n67, 0, -3, abc, 1.5")).toEqual([
      12, 45, 67,
    ]);
  });

  it("returns empty array when no valid IDs are present", () => {
    expect(parsePlaylistPostIds(" ,  abc -1 0 ")).toEqual([]);
  });
});

describe("projectPlaylistRows", () => {
  it("projects live posts and orphan rows across multiple pages", () => {
    const pages: ReadonlyArray<{ readonly data: PlaylistDetailResult["data"] }> =
      [
        {
          data: [
            {
              added_at: "2026-01-01T00:00:00.000Z",
              created_at: "2025-12-31T00:00:00.000Z",
              description: "desc",
              id: 10,
              position: 0,
              post_id: 10,
              thumbnail_key: "thumb.jpg",
              title: "Clip A",
              user_id: "u1",
              user_name: "Alice",
              video_key: "v.mp4",
            },
          ],
        },
        {
          data: [
            {
              added_at: "2026-01-02T00:00:00.000Z",
              orphan: true,
              position: 1,
              post_id: 99,
            },
          ],
        },
      ];

    expect(projectPlaylistRows(pages)).toEqual([
      {
        addedAt: "2026-01-01T00:00:00.000Z",
        createdAt: "2025-12-31T00:00:00.000Z",
        description: "desc",
        id: 10,
        isOrphan: false,
        position: 0,
        postId: 10,
        thumbnailKey: "thumb.jpg",
        title: "Clip A",
        userId: "u1",
        userName: "Alice",
      },
      {
        addedAt: "2026-01-02T00:00:00.000Z",
        createdAt: null,
        description: null,
        id: null,
        isOrphan: true,
        position: 1,
        postId: 99,
        thumbnailKey: null,
        title: null,
        userId: null,
        userName: null,
      },
    ]);
  });
});

describe("selectedPostIdsFromSelection", () => {
  it("extracts positive integer keys from RowSelectionState", () => {
    expect(
      selectedPostIdsFromSelection({
        "12": true,
        "67": true,
        invalid: true,
      }),
    ).toEqual([12, 67]);
  });
});
