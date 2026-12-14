/** @jsxImportSource @sigil/jsx */
import { css } from "src/styles/css";

import { Button } from "./button";
import { IconChevronLeft, IconChevronRight } from "./icons";

const paginationClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "2",
  justifyContent: "center",
  marginTop: "6",
});

const pageLabelClass = css.class({
  color: "fg.muted",
  fontSize: "sm",
  paddingInline: "2",
});

export const Pagination = (props: {
  readonly currentPage: () => number;
  readonly onPageChange: (page: number) => void;
  readonly totalPages: () => number;
}) => (
  <nav aria-label="Pagination" class={paginationClass}>
    <Button
      disabled={() => props.currentPage() <= 1}
      onClick={() => props.onPageChange(Math.max(1, props.currentPage() - 1))}
      size="sm"
      variant="outline"
    >
      <IconChevronLeft size={14} />
      Previous
    </Button>
    <span class={pageLabelClass}>
      {() =>
        `Page ${props.currentPage()} of ${Math.max(1, props.totalPages())}`
      }
    </span>
    <Button
      disabled={() => props.currentPage() >= props.totalPages()}
      onClick={() =>
        props.onPageChange(
          Math.min(props.totalPages(), props.currentPage() + 1),
        )
      }
      size="sm"
      variant="outline"
    >
      Next
      <IconChevronRight size={14} />
    </Button>
  </nav>
);
