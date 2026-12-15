const ROW_GAP = 16;
const PREVIOUS_BUFFER_ROWS = 2;
const NEXT_BUFFER_ROWS = 10;
export const FEED_OVERSCAN_ROWS = 4;

const DEFAULT_ROW_HEIGHT = 300;

export type FeedVirtualPost = {
  readonly id: number;
};

export type FeedPageSummary = {
  readonly itemCount: number;
  readonly page: number;
};

export type FeedRow<T extends FeedVirtualPost> = {
  readonly items: ReadonlyArray<T>;
  readonly key: string;
};

export type FeedRowPosition<T extends FeedVirtualPost> = {
  readonly end: number;
  readonly index: number;
  readonly items: ReadonlyArray<T>;
  readonly key: string;
  readonly size: number;
  readonly start: number;
};

export type FeedLayout<T extends FeedVirtualPost> = {
  readonly estimate: number;
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly rows: ReadonlyArray<FeedRow<T>>;
  readonly totalHeight: number;
};

export type FeedVisibleRange<T extends FeedVirtualPost> = {
  readonly endIndex: number;
  readonly firstVisibleIndex: number;
  readonly lastVisibleIndex: number;
  readonly startIndex: number;
  readonly virtualRows: ReadonlyArray<FeedRowPosition<T>>;
};

export const buildFeedRows = <T extends FeedVirtualPost>({
  columns,
  posts,
}: {
  readonly columns: number;
  readonly posts: ReadonlyArray<T>;
}): ReadonlyArray<FeedRow<T>> => {
  const safeColumns = Math.max(1, Math.floor(columns));
  const rows: Array<FeedRow<T>> = [];
  for (let index = 0; index < posts.length; index += safeColumns) {
    const items = posts.slice(index, index + safeColumns);
    const firstPost = items[0];
    rows.push({
      items,
      key: `${safeColumns}:${firstPost?.id ?? index}`,
    });
  }
  return rows;
};

export const estimateFeedRowHeight = ({
  columns,
  containerWidth,
}: {
  readonly columns: number;
  readonly containerWidth: number;
}): number => {
  if (containerWidth <= 0) {
    return DEFAULT_ROW_HEIGHT;
  }
  const safeColumns = Math.max(1, Math.floor(columns));
  const columnWidth =
    (containerWidth - (safeColumns - 1) * ROW_GAP) / safeColumns;
  return Math.max(ROW_GAP, Math.round(columnWidth * (9 / 16)) + 120 + ROW_GAP);
};

export const computeFeedLayout = <T extends FeedVirtualPost>({
  columns,
  containerWidth,
  measuredHeights,
  posts,
}: {
  readonly columns: number;
  readonly containerWidth: number;
  readonly measuredHeights: Readonly<Record<string, number>>;
  readonly posts: ReadonlyArray<T>;
}): FeedLayout<T> => {
  const rows = buildFeedRows({ columns, posts });
  const estimate = estimateFeedRowHeight({ columns, containerWidth });
  let totalHeight = 0;
  const positions: Array<FeedRowPosition<T>> = [];
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    if (row === undefined) {
      continue;
    }
    const measured = measuredHeights[row.key];
    const size = measured !== undefined && measured > 0 ? measured : estimate;
    const start = totalHeight;
    totalHeight += size;
    positions.push({
      end: totalHeight,
      index,
      items: row.items,
      key: row.key,
      size,
      start,
    });
  }
  return { estimate, positions, rows, totalHeight };
};

const findFirstVisibleRowIndex = <T extends FeedVirtualPost>(
  positions: ReadonlyArray<FeedRowPosition<T>>,
  scrollTop: number,
): number => {
  let low = 0;
  let high = positions.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const position = positions[middle];
    if (position !== undefined && position.end <= scrollTop) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
};

const findLastVisibleRowIndex = <T extends FeedVirtualPost>(
  positions: ReadonlyArray<FeedRowPosition<T>>,
  viewBottom: number,
): number => {
  let low = 0;
  let high = positions.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const position = positions[middle];
    if (position !== undefined && position.start < viewBottom) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low - 1;
};

export const computeVisibleFeedRange = <T extends FeedVirtualPost>({
  overscan = FEED_OVERSCAN_ROWS,
  positions,
  scrollTop,
  viewportHeight,
}: {
  readonly overscan?: number;
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly scrollTop: number;
  readonly viewportHeight: number;
}): FeedVisibleRange<T> => {
  if (positions.length === 0) {
    return {
      endIndex: -1,
      firstVisibleIndex: -1,
      lastVisibleIndex: -1,
      startIndex: 0,
      virtualRows: [],
    };
  }
  const firstVisibleIndex = findFirstVisibleRowIndex(positions, scrollTop);
  if (firstVisibleIndex >= positions.length) {
    return {
      endIndex: positions.length - 1,
      firstVisibleIndex,
      lastVisibleIndex: positions.length - 1,
      startIndex: positions.length,
      virtualRows: [],
    };
  }
  const lastVisibleIndex = Math.max(
    firstVisibleIndex,
    findLastVisibleRowIndex(positions, scrollTop + Math.max(1, viewportHeight)),
  );
  const startIndex = Math.max(0, firstVisibleIndex - overscan);
  const endIndex = Math.min(positions.length - 1, lastVisibleIndex + overscan);
  return {
    endIndex,
    firstVisibleIndex,
    lastVisibleIndex,
    startIndex,
    virtualRows: positions.slice(startIndex, endIndex + 1),
  };
};

export const buildFeedPageSpans = (
  pages: ReadonlyArray<FeedPageSummary>,
): ReadonlyArray<
  FeedPageSummary & { readonly end: number; readonly start: number }
> => {
  const sorted = [...pages]
    .filter((page) => page.itemCount > 0)
    .toSorted((left, right) => left.page - right.page);
  let offset = 0;
  return sorted.map((page) => {
    const start = offset;
    offset += page.itemCount;
    return { ...page, end: offset, start };
  });
};

export const computeAnchorPostIndex = ({
  anchorPage,
  pages,
}: {
  readonly anchorPage: number;
  readonly pages: ReadonlyArray<FeedPageSummary>;
}): number => {
  let index = 0;
  for (const page of pages) {
    if (page.page < anchorPage) {
      index += page.itemCount;
    }
  }
  return index;
};

export const computeAnchorRowIndex = ({
  anchorPostIndex,
  columns,
  rowCount,
}: {
  readonly anchorPostIndex: number;
  readonly columns: number;
  readonly rowCount: number;
}): number | null => {
  if (rowCount <= 0) {
    return null;
  }
  const safeColumns = Math.max(1, Math.floor(columns));
  return Math.min(
    rowCount - 1,
    Math.max(0, Math.floor(anchorPostIndex / safeColumns)),
  );
};

export const computeFirstVisibleFeedPage = <T extends FeedVirtualPost>({
  columns,
  pages,
  positions,
  scrollTop,
}: {
  readonly columns: number;
  readonly pages: ReadonlyArray<FeedPageSummary>;
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly scrollTop: number;
}): number | null => {
  if (positions.length === 0) {
    return null;
  }
  const firstVisibleIndex = findFirstVisibleRowIndex(positions, scrollTop);
  if (firstVisibleIndex >= positions.length) {
    return null;
  }
  const postIndex = firstVisibleIndex * Math.max(1, Math.floor(columns));
  const span = buildFeedPageSpans(pages).find(
    (page) => postIndex >= page.start && postIndex < page.end,
  );
  return span?.page ?? null;
};

export const shouldLoadNextFeedPage = <T extends FeedVirtualPost>({
  bufferRows = NEXT_BUFFER_ROWS,
  positions,
  scrollTop,
  viewportHeight,
}: {
  readonly bufferRows?: number;
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly scrollTop: number;
  readonly viewportHeight: number;
}): boolean => {
  if (positions.length === 0) {
    return false;
  }
  const lastVisibleIndex = findLastVisibleRowIndex(
    positions,
    scrollTop + Math.max(1, viewportHeight),
  );
  return (
    lastVisibleIndex >= 0 && lastVisibleIndex >= positions.length - bufferRows
  );
};

export const shouldLoadPreviousFeedPage = <T extends FeedVirtualPost>({
  bufferRows = PREVIOUS_BUFFER_ROWS,
  positions,
  scrollTop,
}: {
  readonly bufferRows?: number;
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly scrollTop: number;
}): boolean => {
  if (positions.length === 0) {
    return false;
  }
  const firstVisibleIndex = findFirstVisibleRowIndex(positions, scrollTop);
  return (
    firstVisibleIndex < positions.length && firstVisibleIndex <= bufferRows
  );
};

export const computePrependScrollDelta = <T extends FeedVirtualPost>({
  previousFirstKey,
  previousFirstStart,
  positions,
}: {
  readonly positions: ReadonlyArray<FeedRowPosition<T>>;
  readonly previousFirstKey: string;
  readonly previousFirstStart: number;
}): number => {
  const previousFirstRow = positions.find(
    (position) => position.key === previousFirstKey,
  );
  if (previousFirstRow === undefined) {
    return 0;
  }
  return previousFirstRow.start - previousFirstStart;
};
