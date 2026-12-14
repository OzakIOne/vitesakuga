/** @jsxImportSource @sigil/jsx */
import { For } from "sigil/render";
import type { ToastItem } from "src/app/toaster";
import { css } from "src/styles/css";

import { IconButton } from "./button";
import { IconX } from "./icons";

const regionClass = css.class({
  bottom: "4",
  display: "flex",
  flexDirection: "column",
  gap: "2",
  maxWidth: "sm",
  position: "fixed",
  right: "4",
  width: "full",
  zIndex: "toast",
});

const toastBaseClass = css.class({
  alignItems: "flex-start",
  backgroundColor: "bg.panel",
  borderColor: "border",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "md",
  color: "fg",
  display: "flex",
  gap: "3",
  justifyContent: "space-between",
  padding: "3.5",
});

const toastContentClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: "0.5",
});

const toastTitleClass = css.class({
  fontSize: "sm",
  fontWeight: "semibold",
});

const toastDescriptionClass = css.class({
  color: "fg.muted",
  fontSize: "xs",
});

export const ToasterView = (props: {
  readonly items: () => ReadonlyArray<ToastItem>;
  readonly onDismiss: (id: string) => void;
}) => (
  <div aria-live="polite" class={regionClass} role="region">
    {For({
      children: (toast) => (
        <div
          class={toastBaseClass}
          role={toast.kind === "error" ? "alert" : "status"}
        >
          <div class={toastContentClass}>
            <div class={toastTitleClass}>{toast.title}</div>
            {toast.description !== undefined && (
              <div class={toastDescriptionClass}>{toast.description}</div>
            )}
          </div>
          <IconButton
            aria-label="Dismiss notification"
            onClick={() => props.onDismiss(toast.id)}
            size="xs"
          >
            <IconX size={14} />
          </IconButton>
        </div>
      ),
      each: props.items,
      key: (toast) => toast.id,
    })}
  </div>
);
