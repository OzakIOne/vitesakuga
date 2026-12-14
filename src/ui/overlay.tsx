/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { watch } from "sigil/signal";
import { css } from "src/styles/css";

import { IconButton } from "./button";
import { IconX } from "./icons";

const dialogClass = css.class({
  backgroundColor: "bg.panel",
  borderColor: "border",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "fg",
  margin: "auto",
  maxWidth: "lg",
  padding: "0",
  width: "full",
});

const headerClass = css.class({
  alignItems: "center",
  borderBottomColor: "border.subtle",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  justifyContent: "space-between",
  paddingBlock: "3.5",
  paddingInline: "5",
});

const titleClass = css.class({
  fontSize: "lg",
  fontWeight: "semibold",
});

const bodyClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "4",
  padding: "5",
});

export const DialogModal = (props: {
  readonly children?: JsxChild;
  readonly onClose: () => void;
  readonly open: () => boolean;
  readonly title: string;
}) => {
  const bindDialog = (element: HTMLElement) => {
    if (!(element instanceof HTMLDialogElement)) {
      return;
    }
    watch(() => {
      const isOpen = props.open();
      if (isOpen && !element.open) {
        element.showModal();
      } else if (!isOpen && element.open) {
        element.close();
      }
    });
  };

  return (
    <dialog
      aria-label={props.title}
      class={dialogClass}
      onCancel={(event) => {
        event.preventDefault();
        props.onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          props.onClose();
        }
      }}
      ref={bindDialog}
    >
      <div class={headerClass}>
        <h2 class={titleClass}>{props.title}</h2>
        <IconButton aria-label="Close dialog" onClick={props.onClose}>
          <IconX size={16} />
        </IconButton>
      </div>
      <div class={bodyClass}>{props.children}</div>
    </dialog>
  );
};
