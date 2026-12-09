import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { DraggableAttributes } from "@dnd-kit/core";
import type { SyntheticListenerMap } from "@dnd-kit/core/dist/hooks/utilities";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Link } from "@tanstack/react-router";
import {
  FlexRender,
  columnSizingFeature,
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
  type Row,
} from "@tanstack/react-table";
import { useVirtualizer, type VirtualItem } from "@tanstack/react-virtual";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
} from "react";
import { LuGripVertical } from "react-icons/lu";
import { Spinner } from "src/components/ui/feedback";
import { Checkbox } from "src/components/ui/field";
import { HStack } from "src/components/ui/layout";
import { Image } from "src/components/ui/media";
import { Text } from "src/components/ui/typography";
import { assetUrl } from "src/lib/assets/url";
import type {
  PlaylistPostsTableHandle,
  PlaylistPostTableRow,
} from "src/lib/playlists/use-playlist-manager";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import { formatDateUtc } from "src/utils/date-format";

const dragHandleClass = css.class({
  cursor: "grab",
  touchAction: "none",
  borderRadius: "sm",
  padding: 1,
  color: "$tone-400",
  _hover: { color: "$tone-600" },
  _active: { cursor: "grabbing" },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/40",
  },
  _dark: {
    _hover: { color: "$tone-300" },
  },
});

const dragIconClass = css.class({
  height: 4,
  width: 4,
});

const thumbnailClass = css.class({
  height: 12,
  width: 20,
  flexShrink: 0,
  borderRadius: "sm",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  objectFit: "contain",
  _dark: { borderColor: "$tone-700" },
});

const minWidthZeroClass = css.class({
  minWidth: 0,
});

const tableRowClass = css.class({
  position: "absolute",
  top: "var(--row-top)",
  left: 0,
  display: "flex",
  width: "full",
  transform: "var(--row-transform)",
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderColor: "$tone-100",
  backgroundColor: "$white",
  transition: "all",
  _hover: { backgroundColor: "$tone-50" },
  _last: { borderBottomWidth: 0 },
  _dark: {
    borderColor: "$tone-800",
    backgroundColor: "$tone-900",
    _hover: { backgroundColor: "$tone-800/60" },
  },
});

const tableRowDraggingClass = css.class({
  zIndex: "10",
  opacity: 0.6,
  boxShadow: "lg",
});

const tableCellClass = css.class({
  display: "flex",
  width: "var(--cell-width)",
  minWidth: "var(--cell-min-width)",
  flex: "var(--cell-flex)",
  alignItems: "center",
  overflow: "hidden",
  paddingInline: 3,
  paddingBlock: 2,
});

const scrollRegionClass = css.class({
  height: "full",
  overflow: "auto",
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
  },
  _dark: { borderColor: "$tone-700" },
});

const tableClass = css.class({
  display: "grid",
  width: "full",
  fontSize: "sm",
});

const tableHeadClass = css.class({
  position: "sticky",
  top: 0,
  zIndex: "10",
  display: "grid",
  backgroundColor: "$tone-50",
  _dark: { backgroundColor: "$tone-800" },
});

const headerRowClass = css.class({
  display: "flex",
  width: "full",
});

const headerCellClass = css.class({
  display: "flex",
  width: "var(--column-width)",
  minWidth: "var(--column-min-width)",
  flex: "var(--column-flex)",
  alignItems: "center",
  overflow: "hidden",
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderColor: "$tone-200",
  paddingInline: 3,
  paddingBlock: 2.5,
  textAlign: "left",
  fontWeight: "medium",
  color: "$tone-700",
  _dark: {
    borderColor: "$tone-700",
    color: "$tone-200",
  },
});

const headerLabelClass = css.class({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const tableBodyClass = css.class({
  position: "relative",
  display: "grid",
  height: "var(--table-height)",
});

const fetchingRowClass = css.class({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  paddingBlock: 3,
});

const endOfListClass = css.class({
  paddingBlock: 3,
  textAlign: "center",
});

type PlaylistPostsTableProps = {
  manager: PlaylistPostsTableHandle;
};

const ROW_ESTIMATE = 56;
const NEXT_BUFFER_ROWS = 10;

type TableColumnMeta = { grow?: boolean };

type CSSVariableProperties = CSSProperties & {
  [key: `--${string}`]: string | number;
};

const features = tableFeatures({
  columnSizingFeature,
  // SAFETY: phantom type-only slot; the value is ignored at runtime, only the
  // declared type is used to type `columnDef.meta` for this table's columns.
  columnMeta: {} as TableColumnMeta,
  rowSelectionFeature,
});
type Features = typeof features;

const columnHelper = createColumnHelper<Features, PlaylistPostTableRow>();

// Per-row sortable API shared with the drag-handle cell rendered by the
// generic cell loop (the handle needs the row's listeners, which live on the
// row's useSortable instance, not on the cell).
type RowDragContextValue = {
  attributes: DraggableAttributes;
  disabled: boolean;
  listeners: SyntheticListenerMap | undefined;
  setActivatorNodeRef: (node: HTMLElement | null) => void;
  title: string | null;
};

const RowDragContext = createContext<RowDragContextValue | null>(null);

/** Grip handle that starts a row drag; disabled for orphan rows. */
function RowDragHandle() {
  const context = useContext(RowDragContext);
  if (!context || context.disabled) {
    return null;
  }
  const { attributes, listeners, setActivatorNodeRef, title } = context;

  return (
    <button
      {...attributes}
      {...listeners}
      aria-label={title ? `Drag to reorder ${title}` : "Drag to reorder post"}
      className={dragHandleClass}
      ref={setActivatorNodeRef}
      type="button"
    >
      <LuGripVertical aria-hidden="true" className={dragIconClass} />
    </button>
  );
}

// Keep static column config out of the render loop.
const columns = columnHelper.columns([
  columnHelper.display({
    id: "drag",
    size: 36,
    cell: () => <RowDragHandle />,
  }),
  columnHelper.display({
    id: "select",
    size: 44,
    header: ({ table }) => (
      <Checkbox.Root
        aria-label="Select all rows"
        checked={
          table.getIsAllPageRowsSelected()
            ? true
            : table.getIsSomePageRowsSelected()
              ? "indeterminate"
              : false
        }
        onCheckedChange={({ checked }) => {
          table.toggleAllPageRowsSelected(
            checked === "indeterminate" ? false : checked,
          );
        }}
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control />
        <Checkbox.Indicator />
      </Checkbox.Root>
    ),
    cell: ({ row }) => {
      if (row.original.isOrphan) {
        return <span aria-hidden="true" />;
      }
      return (
        <Checkbox.Root
          aria-label={`Select row ${row.original.postId}`}
          checked={row.getIsSelected()}
          onCheckedChange={() => row.toggleSelected()}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control />
          <Checkbox.Indicator />
        </Checkbox.Root>
      );
    },
  }),
  columnHelper.accessor("title", {
    header: "Title",
    size: 340,
    cell: ({ row }) => {
      const item = row.original;
      if (item.isOrphan) {
        return (
          <Text color="gray.500" fontSize="sm">
            Post deleted
          </Text>
        );
      }
      return (
        <HStack gap={3} minW={0}>
          {item.thumbnailKey && (
            <Image
              alt=""
              className={thumbnailClass}
              src={assetUrl(item.thumbnailKey)}
            />
          )}
          <Link
            className={minWidthZeroClass}
            params={{ postId: String(item.postId) }}
            to="/posts/$postId"
          >
            <Text fontWeight="medium" lineClamp={2}>
              {item.title}
            </Text>
          </Link>
        </HStack>
      );
    },
  }),
  columnHelper.accessor("description", {
    header: "Description",
    meta: { grow: true },
    minSize: 240,
    size: 360,
    cell: ({ getValue }) => {
      const description = getValue();
      if (!description) return <Text color="gray.400">—</Text>;
      return (
        <Text color="gray.600" fontSize="sm" lineClamp={2}>
          {description}
        </Text>
      );
    },
  }),
  columnHelper.accessor("userName", {
    header: "Author",
    size: 160,
    cell: ({ row }) => {
      const item = row.original;
      if (item.isOrphan || !item.userName || !item.userId) {
        return <Text color="gray.400">—</Text>;
      }
      return (
        <Link
          className={minWidthZeroClass}
          params={{ id: item.userId }}
          to="/users/$id"
        >
          <Text fontSize="sm" lineClamp={1}>
            {item.userName}
          </Text>
        </Link>
      );
    },
  }),
  columnHelper.accessor("addedAt", {
    header: "Date added",
    size: 150,
    cell: ({ getValue }) => (
      <Text color="gray.600" fontSize="sm">
        {formatDateUtc(getValue())}
      </Text>
    ),
  }),
]);

type PlaylistRowProps = {
  canReorder: boolean;
  measureElement: (node: Element | null) => void;
  row: Row<Features, PlaylistPostTableRow>;
  virtualRow: VirtualItem;
};

/**
 * One sortable virtualized row. The virtualizer positions the row with
 * translateY; the sortable delta is added on top of it while dragging.
 */
function PlaylistRow({
  canReorder,
  measureElement,
  row,
  virtualRow,
}: PlaylistRowProps) {
  const dragDisabled = !canReorder || row.original.isOrphan;
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
  } = useSortable({ disabled: dragDisabled, id: row.original.postId });

  // Stable combined ref: dnd-kit droppable registration + virtualizer
  // measurement must not be torn down and re-run on every render.
  const rowRef = useCallback(
    (node: HTMLTableRowElement | null) => {
      setNodeRef(node);
      measureElement(node);
    },
    [measureElement, setNodeRef],
  );

  const dragContext = useMemo<RowDragContextValue>(
    () => ({
      attributes,
      disabled: dragDisabled,
      listeners,
      setActivatorNodeRef,
      title: row.original.title,
    }),
    [
      attributes,
      dragDisabled,
      listeners,
      row.original.title,
      setActivatorNodeRef,
    ],
  );
  const rowStyle: CSSVariableProperties = {
    // Rows are positioned with `top` (not transform) because dnd-kit
    // measures droppables transform-agnostically; the sortable delta is
    // the only transform applied.
    "--row-top": `${virtualRow.start}px`,
    "--row-transform":
      transform?.y != null ? `translate3d(0, ${transform.y}px, 0)` : "none",
  };

  return (
    <RowDragContext.Provider value={dragContext}>
      <tr
        className={cx(tableRowClass, isDragging && tableRowDraggingClass)}
        data-index={virtualRow.index}
        ref={rowRef}
        style={rowStyle}
      >
        {row.getAllCells().map((cell) => {
          const grow = cell.column.columnDef.meta?.grow ?? false;
          const cellStyle: CSSVariableProperties = {
            "--cell-flex": grow ? "1 1 0%" : "0 0 auto",
            "--cell-min-width": grow ? "0px" : `${cell.column.getSize()}px`,
            "--cell-width": grow ? "auto" : `${cell.column.getSize()}px`,
          };
          return (
            <td className={tableCellClass} key={cell.id} style={cellStyle}>
              <FlexRender cell={cell} />
            </td>
          );
        })}
      </tr>
    </RowDragContext.Provider>
  );
}

export function PlaylistPostsTable({ manager }: PlaylistPostsTableProps) {
  const {
    canReorder,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    onReorder,
    onRowSelectionChange,
    rowSelection,
    rows,
  } = manager;
  const scrollRef = useRef<HTMLElement>(null);

  const sortableIds = useMemo(() => rows.map((row) => row.postId), [rows]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Small movement threshold so clicks on row content still land as clicks.
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!canReorder) {
        return;
      }
      const { active, over } = event;
      if (!over || active.id === over.id) {
        return;
      }
      const oldIndex = rows.findIndex((row) => row.postId === active.id);
      const newIndex = rows.findIndex((row) => row.postId === over.id);
      if (oldIndex === -1 || newIndex === -1) {
        return;
      }
      onReorder(
        arrayMove(rows.slice(), oldIndex, newIndex).map((row) => row.postId),
      );
    },
    [canReorder, onReorder, rows],
  );

  const table = useTable({
    columns,
    data: rows,
    features,
    getRowId: (row) => String(row.postId),
    onRowSelectionChange,
    state: { rowSelection },
  });
  const { FlexRender } = table;

  const tableRows = table.getRowModel().rows;
  // oxlint-disable-next-line react/incompatible-library -- TanStack Virtual returns a mutable Virtualizer instance whose methods are not referentially stable; memoizing them would produce stale UI, so the compiler skips this component
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    estimateSize: () => ROW_ESTIMATE,
    getItemKey: (index) => tableRows[index]?.id ?? index,
    getScrollElement: () => scrollRef.current,
    overscan: 6,
  });
  const virtualItems = virtualizer.getVirtualItems();
  const tableStyle: CSSVariableProperties = {
    "--table-height": `${virtualizer.getTotalSize()}px`,
  };

  useEffect(() => {
    const lastItem = virtualItems[virtualItems.length - 1];
    if (
      lastItem &&
      lastItem.index >= tableRows.length - NEXT_BUFFER_ROWS &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    tableRows.length,
    virtualItems,
  ]);

  return (
    <section
      aria-label="Playlist posts"
      className={scrollRegionClass}
      ref={scrollRef}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable data table must be keyboard focusable
      tabIndex={0}
    >
      <DndContext
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <table aria-label="Playlist posts" className={tableClass}>
          <thead className={tableHeadClass}>
            {table.getHeaderGroups().map((group) => (
              <tr className={headerRowClass} key={group.id}>
                {group.headers.map((header) => {
                  const grow = header.column.columnDef.meta?.grow ?? false;
                  const headerStyle: CSSVariableProperties = {
                    "--column-flex": grow ? "1 1 0%" : "0 0 auto",
                    "--column-min-width": grow
                      ? "0px"
                      : `${header.column.getSize()}px`,
                    "--column-width": grow
                      ? "auto"
                      : `${header.column.getSize()}px`,
                  };
                  return (
                    <th
                      className={headerCellClass}
                      key={header.id}
                      style={headerStyle}
                    >
                      <span className={headerLabelClass}>
                        {header.isPlaceholder ? null : (
                          <FlexRender header={header} />
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className={tableBodyClass} style={tableStyle}>
            <SortableContext
              items={sortableIds}
              strategy={verticalListSortingStrategy}
            >
              {virtualItems.map((virtualRow) => {
                const row = tableRows[virtualRow.index];
                if (!row) return null;
                return (
                  <PlaylistRow
                    canReorder={canReorder}
                    key={row.id}
                    measureElement={virtualizer.measureElement}
                    row={row}
                    virtualRow={virtualRow}
                  />
                );
              })}
            </SortableContext>
          </tbody>
        </table>
      </DndContext>
      {isFetchingNextPage && (
        <div className={fetchingRowClass}>
          <Spinner size="sm" />
        </div>
      )}
      {!hasNextPage && tableRows.length > 0 && (
        <div className={endOfListClass}>
          <Text color="gray.500" fontSize="sm">
            End of playlist
          </Text>
        </div>
      )}
    </section>
  );
}
