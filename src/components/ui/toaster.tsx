"use client";

import {
  Portal,
  Toast,
  Toaster as ArkToaster,
  createToaster,
} from "@ark-ui/react";
import { LuCircleAlert, LuCircleCheck, LuLoader, LuX } from "react-icons/lu";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

const indicatorSuccessClass = css.class({
  color: "$success-600",
  marginTop: 0.5,
  height: 4,
  width: 4,
  flexShrink: 0,
});

const indicatorErrorClass = css.class({
  color: "$danger-600",
  marginTop: 0.5,
  height: 4,
  width: 4,
  flexShrink: 0,
});

const indicatorLoadingClass = css.class({
  color: "$accent-600",
  marginTop: 0.5,
  height: 4,
  width: 4,
  flexShrink: 0,
  animation: "spin 1s linear infinite",
  _dark: { color: "$accent-400" },
});

const toastRootBaseClass = css.class({
  pointerEvents: "auto",
  display: "flex",
  width: "full",
  alignItems: "flex-start",
  gap: 3,
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  backgroundColor: "$white",
  padding: 4,
  boxShadow: "lg",
  _dark: { backgroundColor: "$tone-800" },
});

const toastDefaultBorderClass = css.class({
  borderColor: "$tone-200",
  _dark: { borderColor: "$tone-700" },
});

const toastSuccessBorderClass = css.class({
  borderColor: "$success-200",
  _dark: { borderColor: "$success-800" },
});

const toastErrorBorderClass = css.class({
  borderColor: "$danger-200",
  _dark: { borderColor: "$danger-800" },
});

const toastBodyClass = css.class({
  display: "flex",
  minWidth: 0,
  flex: "1 1 0%",
  flexDirection: "column",
  gap: 1,
});

const toastTitleClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "semibold",
  _dark: { color: "$tone-100" },
});

const toastDescriptionClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "1.25rem",
  _dark: { color: "$tone-300" },
});

const toastActionClass = css.class({
  color: "$accent-600",
  flexShrink: 0,
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
  _hover: { textDecoration: "underline" },
  _dark: { color: "$accent-400" },
});

const toastCloseClass = css.class({
  color: "$tone-500",
  flexShrink: 0,
  borderRadius: "sm",
  padding: 1,
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$tone-700",
  },
  _dark: {
    color: "$tone-400",
    _hover: {
      backgroundColor: "$tone-700",
      color: "$tone-200",
    },
  },
});

export const toaster = createToaster({
  pauseOnPageIdle: true,
  placement: "bottom-end",
  overlap: true,
  gap: 24,
});

function ToastIndicator({ type }: { type: string | undefined }) {
  if (type === "success") {
    return (
      <LuCircleCheck aria-hidden="true" className={indicatorSuccessClass} />
    );
  }
  if (type === "error") {
    return <LuCircleAlert aria-hidden="true" className={indicatorErrorClass} />;
  }
  return <LuLoader aria-hidden="true" className={indicatorLoadingClass} />;
}

export const Toaster = () => (
  <Portal>
    <ArkToaster toaster={toaster}>
      {(toast) => (
        <Toast.Root
          className={cx(
            toastRootBaseClass,
            toast.type === "success"
              ? toastSuccessBorderClass
              : toast.type === "error"
                ? toastErrorBorderClass
                : toastDefaultBorderClass,
          )}
        >
          <ToastIndicator type={toast.type} />
          <div className={toastBodyClass}>
            {toast.title && (
              <Toast.Title className={toastTitleClass}>
                {toast.title}
              </Toast.Title>
            )}
            {toast.description && (
              <Toast.Description className={toastDescriptionClass}>
                {toast.description}
              </Toast.Description>
            )}
          </div>
          {toast.action && (
            <Toast.ActionTrigger className={toastActionClass}>
              {toast.action.label}
            </Toast.ActionTrigger>
          )}
          {toast.closable && (
            <Toast.CloseTrigger
              aria-label="Dismiss notification"
              className={toastCloseClass}
            >
              <LuX aria-hidden="true" />
            </Toast.CloseTrigger>
          )}
        </Toast.Root>
      )}
    </ArkToaster>
  </Portal>
);
