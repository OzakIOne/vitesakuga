/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { css } from "src/styles/css";

const shellClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "4xl",
  paddingBlock: "8",
  paddingInline: "4",
  width: "full",
});

const headerClass = css.class({
  borderBottomColor: "border.subtle",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "2",
  paddingBottom: "4",
});

const titleClass = css.class({
  fontSize: "3xl",
  fontWeight: "bold",
  lineHeight: "tight",
});

const subtitleClass = css.class({
  color: "fg.muted",
  fontSize: "md",
});

export const EditorialShell = (props: {
  readonly children?: JsxChild;
  readonly meta?: JsxChild;
  readonly subtitle?: string;
  readonly title: string;
}) => (
  <article class={shellClass}>
    <header class={headerClass}>
      {props.meta}
      <h1 class={titleClass}>{props.title}</h1>
      {props.subtitle !== undefined && (
        <p class={subtitleClass}>{props.subtitle}</p>
      )}
    </header>
    {props.children}
  </article>
);
