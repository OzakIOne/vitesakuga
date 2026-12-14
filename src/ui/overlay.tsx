/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { watch } from "sigil/signal";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

import { Button, CloseButton } from "./button";

const dialogBaseClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "xl",
  color: "$tone-900",
  margin: "auto",
  maxHeight: "90dvh",
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: 0,
  width: "calc(100% - 2rem)",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
    color: "$tone-100",
  },
});

const dialogSizes = {
  lg: css.class({ maxWidth: "lg" }),
  md: css.class({ maxWidth: "md" }),
  sm: css.class({ maxWidth: "sm" }),
  xl: css.class({ maxWidth: "2xl" }),
} as const;

const headerClass = css.class({
  alignItems: "center",
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  justifyContent: "space-between",
  paddingBlock: 3.5,
  paddingInline: 5,
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const bodyClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
  padding: 5,
});

const confirmActionsClass = css.class({
  display: "flex",
  gap: 2,
  justifyContent: "flex-end",
  marginTop: 2,
});

const confirmMessageClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-300",
  },
});

export const DialogModal = (props: {
  readonly children?: JsxChild;
  readonly closeAriaLabel?: string;
  readonly onClose: () => void;
  readonly open: () => boolean;
  readonly role?: "dialog" | "alertdialog";
  readonly size?: keyof typeof dialogSizes;
  readonly title: string;
}) => {
  const bindDialog = (element: HTMLElement) => {
    if (
      globalThis.HTMLDialogElement === undefined ||
      !(element instanceof HTMLDialogElement)
    ) {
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
      class={cx(dialogBaseClass, dialogSizes[props.size ?? "lg"])}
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
      role={props.role}
    >
      <div class={headerClass}>
        <h2 class={titleClass}>{props.title}</h2>
        <CloseButton
          aria-label={props.closeAriaLabel ?? "Close dialog"}
          onClick={props.onClose}
          size="sm"
        />
      </div>
      <div class={bodyClass}>{props.children}</div>
    </dialog>
  );
};

export const ConfirmationDialog = (props: {
  readonly cancelLabel?: string;
  readonly confirmLabel?: string;
  readonly loading?: boolean | (() => boolean);
  readonly message: string | (() => string);
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly open: () => boolean;
  readonly title: string;
}) => (
  <DialogModal
    onClose={props.onClose}
    open={props.open}
    role="alertdialog"
    size="sm"
    title={props.title}
  >
    <p class={confirmMessageClass}>{props.message}</p>
    <div class={confirmActionsClass}>
      <Button onClick={props.onClose} size="sm" variant="outline">
        {props.cancelLabel ?? "Cancel"}
      </Button>
      <Button
        {...(props.loading !== undefined ? { loading: props.loading } : {})}
        onClick={props.onConfirm}
        size="sm"
        variant="danger"
      >
        {props.confirmLabel ?? "Confirm"}
      </Button>
    </div>
  </DialogModal>
);
