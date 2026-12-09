import type {
  MarkdownComponentProps,
  MarkdownComponents,
} from "@tanstack/markdown/react";
import { Markdown } from "@tanstack/markdown/react";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

const tableContainerClass = css.class({
  width: "full",
  overflowX: "auto",
  borderRadius: "lg",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
  },
});

type MarkdownContentProps = {
  children: string;
  className?: string;
};

/**
 * Tables scroll horizontally, so they need a keyboard-reachable scroll
 * region with an accessible name. `display: block` on the table itself would
 * do that by removing the table semantics assistive tech relies on.
 */
const MarkdownTable = ({
  children,
  ...props
}: MarkdownComponentProps<"table">) => (
  <section
    aria-label="Table"
    className={tableContainerClass}
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a horizontally scrollable region must be keyboard focusable
    tabIndex={0}
  >
    <table {...props}>{children}</table>
  </section>
);

const COMPONENTS: MarkdownComponents = { table: MarkdownTable };

/**
 * Shared renderer for repository-authored Markdown content.
 *
 * TanStack Markdown keeps raw HTML disabled by default, so repository-authored
 * content cannot introduce HTML through this renderer.
 */
export function MarkdownContent({ children, className }: MarkdownContentProps) {
  return (
    <div className={cx("markdown-prose", className)}>
      <Markdown components={COMPONENTS}>{children}</Markdown>
    </div>
  );
}
