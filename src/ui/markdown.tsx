/** @jsxImportSource @sigil/jsx */
import { renderHtml } from "@tanstack/markdown/html";
import sanitizeHtml from "sanitize-html";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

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

const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ["href", "name", "target", "rel"],
    code: ["class"],
    img: ["src", "alt", "title", "width", "height"],
  },
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "h1",
    "h2",
    "h3",
    "h4",
    "img",
    "del",
    "pre",
    "code",
  ],
};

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
    return sanitizeHtml(renderHtml(raw), sanitizeOptions);
  };
  return (
    <div
      class={cx("markdown-prose", proseClass, props.class)}
      innerHTML={html}
    />
  );
};
