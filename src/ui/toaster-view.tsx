/** @jsxImportSource @sigil/jsx */
import { For } from "sigil/render";
import type { ToastItem } from "src/app/toaster";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

import { CloseButton } from "./button";
import {
  IconCircleAlert,
  IconCircleCheck,
  IconInfo,
  IconTriangleAlert,
} from "./icons";

const regionClass = css.class({
  bottom: 4,
  display: "flex",
  flexDirection: "column",
  gap: 2,
  maxWidth: "sm",
  position: "fixed",
  right: 4,
  width: "calc(100% - 2rem)",
  zIndex: "50",
});

const toastBaseClass = css.class({
  alignItems: "flex-start",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderLeftWidth: "4px",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "lg",
  color: "$tone-900",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
  padding: 3.5,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
    color: "$tone-100",
  },
});

const toastKindBorders = {
  error: css.class({
    borderLeftColor: "$danger-600",
    _dark: { borderLeftColor: "$danger-500" },
  }),
  info: css.class({
    borderLeftColor: "$accent-600",
    _dark: { borderLeftColor: "$accent-500" },
  }),
  success: css.class({
    borderLeftColor: "$success-600",
    _dark: { borderLeftColor: "$success-500" },
  }),
  warning: css.class({
    borderLeftColor: "$warning-600",
    _dark: { borderLeftColor: "$warning-500" },
  }),
} as const;

const iconColors = {
  error: css.class({
    color: "$danger-600",
    flexShrink: 0,
    marginTop: 0.5,
    _dark: { color: "$danger-400" },
  }),
  info: css.class({
    color: "$accent-600",
    flexShrink: 0,
    marginTop: 0.5,
    _dark: { color: "$accent-400" },
  }),
  success: css.class({
    color: "$success-600",
    flexShrink: 0,
    marginTop: 0.5,
    _dark: { color: "$success-400" },
  }),
  warning: css.class({
    color: "$warning-600",
    flexShrink: 0,
    marginTop: 0.5,
    _dark: { color: "$warning-400" },
  }),
} as const;

const toastContentClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: 0.5,
});

const toastTitleClass = css.class({
  fontSize: "sm",
  fontWeight: "semibold",
});

const toastDescriptionClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const renderIcon = (kind: ToastItem["kind"]) => {
  if (kind === "error") return <IconCircleAlert size={16} />;
  if (kind === "success") return <IconCircleCheck size={16} />;
  if (kind === "warning") return <IconTriangleAlert size={16} />;
  return <IconInfo size={16} />;
};

export const ToasterView = (props: {
  readonly items: () => ReadonlyArray<ToastItem>;
  readonly onDismiss: (id: string) => void;
}) => (
  <div aria-live="polite" class={regionClass} role="region">
    {For({
      children: (toast) => (
        <div
          class={cx(toastBaseClass, toastKindBorders[toast.kind])}
          role={toast.kind === "error" ? "alert" : "status"}
        >
          <span class={iconColors[toast.kind]}>{renderIcon(toast.kind)}</span>
          <div class={toastContentClass}>
            <div class={toastTitleClass}>{toast.title}</div>
            {toast.description !== undefined && (
              <div class={toastDescriptionClass}>{toast.description}</div>
            )}
          </div>
          <CloseButton
            aria-label="Dismiss notification"
            onClick={() => props.onDismiss(toast.id)}
            size="xs"
          />
        </div>
      ),
      each: props.items,
      key: (toast) => toast.id,
    })}
  </div>
);
