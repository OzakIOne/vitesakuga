/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { css } from "src/styles/css";

import { Button } from "./button";
import { IconChevronLeft, IconChevronRight } from "./icons";

const paginationClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
  justifyContent: "center",
  marginTop: 6,
});

const ellipsisClass = css.class({
  color: "$tone-500",
  fontSize: "sm",
  paddingInline: 1.5,
  userSelect: "none",
  _dark: {
    color: "$tone-400",
  },
});

type PageToken =
  | { readonly kind: "page"; readonly value: number }
  | { readonly key: string; readonly kind: "ellipsis" };

const buildPageTokens = (
  current: number,
  total: number,
): ReadonlyArray<PageToken> => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => ({
      kind: "page" as const,
      value: index + 1,
    }));
  }

  const tokens: Array<PageToken> = [{ kind: "page", value: 1 }];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    tokens.push({ key: "ellipsis-left", kind: "ellipsis" });
  }
  for (let page = start; page <= end; page += 1) {
    tokens.push({ kind: "page", value: page });
  }
  if (end < total - 1) {
    tokens.push({ key: "ellipsis-right", kind: "ellipsis" });
  }
  tokens.push({ kind: "page", value: total });
  return tokens;
};

export const Pagination = (props: {
  readonly currentPage: () => number;
  readonly onPageChange: (page: number) => void;
  readonly totalPages: () => number;
}) =>
  Show({
    children: () => (
      <nav aria-label="Pagination" class={paginationClass}>
        <Button
          aria-label="Previous page"
          disabled={() => props.currentPage() <= 1}
          onClick={() =>
            props.onPageChange(Math.max(1, props.currentPage() - 1))
          }
          size="sm"
          variant="outline"
        >
          <IconChevronLeft size={14} />
          Previous
        </Button>

        {For({
          children: (token) =>
            token.kind === "ellipsis" ? (
              <span aria-hidden="true" class={ellipsisClass}>
                …
              </span>
            ) : (
              <Button
                aria-current={() =>
                  props.currentPage() === token.value ? "page" : undefined
                }
                onClick={() => props.onPageChange(token.value)}
                size="sm"
                variant={
                  props.currentPage() === token.value ? "solid" : "outline"
                }
              >
                {token.value}
              </Button>
            ),
          each: () => buildPageTokens(props.currentPage(), props.totalPages()),
          key: (token) =>
            token.kind === "ellipsis" ? token.key : `page-${token.value}`,
        })}

        <Button
          aria-label="Next page"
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
    ),
    when: () => props.totalPages() > 1,
  });
