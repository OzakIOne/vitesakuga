import { describe, expect, it } from "vitest";

import {
  buildFeedPageSpans,
  buildFeedRows,
  computeAnchorPostIndex,
  computeAnchorRowIndex,
  computeFeedLayout,
  computeFirstVisibleFeedPage,
  computePrependScrollDelta,
  computeVisibleFeedRange,
  estimateFeedRowHeight,
  shouldLoadNextFeedPage,
  shouldLoadPreviousFeedPage,
} from "./feed-virtualizer";

const posts = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: index + 1 }));

const pages = [
  { itemCount: 30, page: 0 },
  { itemCount: 30, page: 1 },
  { itemCount: 12, page: 2 },
];

describe("feed virtualizer helpers", () => {
  it("chunks posts into responsive rows with stable keys per column count", () => {
    const items = posts(5);
    const oneColumn = buildFeedRows({ columns: 1, posts: items });
    const threeColumns = buildFeedRows({ columns: 3, posts: items });

    expect(oneColumn.map((row) => row.items.map((post) => post.id))).toEqual([
      [1],
      [2],
      [3],
      [4],
      [5],
    ]);
    expect(threeColumns.map((row) => row.key)).toEqual(["3:1", "3:4"]);
    expect(threeColumns.map((row) => row.items.length)).toEqual([3, 2]);
  });

  it("estimates row height from column width and row gap", () => {
    expect(estimateFeedRowHeight({ columns: 3, containerWidth: 1000 })).toBe(
      Math.round(((1000 - 32) / 3) * (9 / 16)) + 120 + 16,
    );
    expect(estimateFeedRowHeight({ columns: 3, containerWidth: 0 })).toBe(300);
  });

  it("builds offsets from measured rows and the estimate for the rest", () => {
    const layout = computeFeedLayout({
      columns: 2,
      containerWidth: 800,
      measuredHeights: { "2:1": 220 },
      posts: posts(4),
    });

    expect(layout.rows).toHaveLength(2);
    expect(layout.estimate).toBe(
      Math.round(((800 - 16) / 2) * (9 / 16)) + 120 + 16,
    );
    expect(layout.positions[0]).toMatchObject({
      end: 220,
      key: "2:1",
      size: 220,
      start: 0,
    });
    expect(layout.positions[1]?.start).toBe(220);
    expect(layout.totalHeight).toBe(220 + layout.estimate);
  });

  it("computes the visible range with overscan", () => {
    const layout = computeFeedLayout({
      columns: 1,
      containerWidth: 500,
      measuredHeights: Object.fromEntries(
        Array.from({ length: 20 }, (_, index) => [`1:${index + 1}`, 100]),
      ),
      posts: posts(20),
    });
    const range = computeVisibleFeedRange({
      overscan: 1,
      positions: layout.positions,
      scrollTop: 500,
      viewportHeight: 250,
    });

    expect(range.firstVisibleIndex).toBe(5);
    expect(range.lastVisibleIndex).toBe(7);
    expect(range.startIndex).toBe(4);
    expect(range.endIndex).toBe(8);
    expect(range.virtualRows.map((row) => row.index)).toEqual([4, 5, 6, 7, 8]);
  });

  it("returns an empty visible range when the list is empty or past the end", () => {
    const empty = computeVisibleFeedRange({
      positions: [],
      scrollTop: 0,
      viewportHeight: 400,
    });
    expect(empty.virtualRows).toEqual([]);

    const layout = computeFeedLayout({
      columns: 1,
      containerWidth: 500,
      measuredHeights: { "1:1": 100 },
      posts: posts(1),
    });
    const pastEnd = computeVisibleFeedRange({
      positions: layout.positions,
      scrollTop: 500,
      viewportHeight: 400,
    });
    expect(pastEnd.virtualRows).toEqual([]);
    expect(pastEnd.startIndex).toBe(1);
  });

  it("derives anchor post index and row from page boundaries", () => {
    expect(computeAnchorPostIndex({ anchorPage: 2, pages })).toBe(60);
    expect(
      computeAnchorRowIndex({
        anchorPostIndex: 60,
        columns: 3,
        rowCount: 24,
      }),
    ).toBe(20);
    expect(
      computeAnchorRowIndex({
        anchorPostIndex: 0,
        columns: 3,
        rowCount: 0,
      }),
    ).toBeNull();
  });

  it("finds the logical page of the first visible row", () => {
    const layout = computeFeedLayout({
      columns: 3,
      containerWidth: 1200,
      measuredHeights: Object.fromEntries(
        Array.from({ length: 24 }, (_, index) => [`3:${index * 3 + 1}`, 100]),
      ),
      posts: posts(72),
    });

    expect(
      computeFirstVisibleFeedPage({
        columns: 3,
        pages,
        positions: layout.positions,
        scrollTop: 0,
      }),
    ).toBe(0);
    expect(
      computeFirstVisibleFeedPage({
        columns: 3,
        pages,
        positions: layout.positions,
        scrollTop: 1100,
      }),
    ).toBe(1);
    expect(
      computeFirstVisibleFeedPage({
        columns: 3,
        pages,
        positions: layout.positions,
        scrollTop: 2200,
      }),
    ).toBe(2);
    expect(
      computeFirstVisibleFeedPage({
        columns: 3,
        pages,
        positions: layout.positions,
        scrollTop: 9999,
      }),
    ).toBeNull();
  });

  it("builds page spans by skipping empty pages", () => {
    expect(
      buildFeedPageSpans([
        { itemCount: 10, page: 2 },
        { itemCount: 0, page: 1 },
        { itemCount: 5, page: 0 },
      ]),
    ).toEqual([
      { end: 5, itemCount: 5, page: 0, start: 0 },
      { end: 15, itemCount: 10, page: 2, start: 5 },
    ]);
  });

  it("triggers next loads near the bottom and previous loads near the top", () => {
    const layout = computeFeedLayout({
      columns: 1,
      containerWidth: 500,
      measuredHeights: Object.fromEntries(
        Array.from({ length: 20 }, (_, index) => [`1:${index + 1}`, 100]),
      ),
      posts: posts(20),
    });

    expect(
      shouldLoadNextFeedPage({
        positions: layout.positions,
        scrollTop: 0,
        viewportHeight: 500,
      }),
    ).toBe(false);
    expect(
      shouldLoadNextFeedPage({
        positions: layout.positions,
        scrollTop: 1000,
        viewportHeight: 500,
      }),
    ).toBe(true);
    expect(
      shouldLoadNextFeedPage({
        positions: layout.positions,
        scrollTop: 1500,
        viewportHeight: 500,
      }),
    ).toBe(true);
    expect(
      shouldLoadPreviousFeedPage({
        positions: layout.positions,
        scrollTop: 500,
      }),
    ).toBe(false);
    expect(
      shouldLoadPreviousFeedPage({
        positions: layout.positions,
        scrollTop: 150,
      }),
    ).toBe(true);
  });

  it("computes the scroll delta for prepended rows", () => {
    const before = computeFeedLayout({
      columns: 1,
      containerWidth: 500,
      measuredHeights: { "1:1": 100, "1:2": 100 },
      posts: posts(2),
    });
    const after = computeFeedLayout({
      columns: 1,
      containerWidth: 500,
      measuredHeights: { "1:0": 150, "1:1": 100, "1:2": 100 },
      posts: [{ id: 0 }, ...posts(2)],
    });

    expect(
      computePrependScrollDelta({
        positions: after.positions,
        previousFirstKey: before.rows[0]?.key ?? "",
        previousFirstStart: 0,
      }),
    ).toBe(150);
    expect(
      computePrependScrollDelta({
        positions: after.positions,
        previousFirstKey: "missing",
        previousFirstStart: 0,
      }),
    ).toBe(0);
  });
});
