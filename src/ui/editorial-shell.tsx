/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { css } from "src/styles/css";

const shellClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginInline: "auto",
  maxWidth: "3xl",
  paddingBlock: 12,
  paddingInline: 4,
  width: "full",
  sm: {
    paddingBlock: 20,
    paddingInline: 6,
  },
});

const headerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const eyebrowClass = css.class({
  color: "$accent-600",
  fontSize: "sm",
  fontWeight: "semibold",
  letterSpacing: "wide",
  textTransform: "uppercase",
  _dark: {
    color: "$accent-400",
  },
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "4xl",
  fontWeight: "bold",
  letterSpacing: "tight",
  lineHeight: "tight",
  sm: {
    fontSize: "5xl",
  },
  _dark: {
    color: "$tone-100",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "base",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-400",
  },
});

export const EditorialShell = (props: {
  readonly children?: JsxChild;
  readonly eyebrow?: string;
  readonly meta?: JsxChild;
  readonly subtitle?: string;
  readonly title: string;
}) => (
  <article class={shellClass}>
    <header class={headerClass}>
      {props.eyebrow !== undefined && (
        <p class={eyebrowClass}>{props.eyebrow}</p>
      )}
      {props.meta}
      <h1 class={titleClass}>{props.title}</h1>
      {props.subtitle !== undefined && (
        <p class={subtitleClass}>{props.subtitle}</p>
      )}
    </header>
    {props.children}
  </article>
);
