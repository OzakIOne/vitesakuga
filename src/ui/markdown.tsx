/** @jsxImportSource @sigil/jsx */
import { renderHtml } from "@tanstack/markdown/html";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import { sanitizeMarkdownHtml } from "src/ui/markdown-sanitize";

const proseClass = css.class({
  color: "$tone-700",
  display: "flex",
  flexDirection: "column",
  gap: 3,
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-300",
  },
});

const isStringAccessor = (
  value: string | (() => string),
): value is () => string => typeof value === "function";

export const MarkdownContent = (props: {
  readonly class?: string;
  readonly content: string | (() => string);
}) => {
  const html = () => {
    const raw = isStringAccessor(props.content)
      ? props.content()
      : props.content;
    return sanitizeMarkdownHtml(renderHtml(raw));
  };
  return (
    <div
      class={cx("markdown-prose", proseClass, props.class)}
      innerHTML={html}
    />
  );
};
