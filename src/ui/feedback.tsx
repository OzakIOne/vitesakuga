/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

import {
  IconCircleAlert,
  IconCircleCheck,
  IconInfo,
  IconLoader,
  IconTriangleAlert,
} from "./icons";

const alertBaseClass = css.class({
  alignItems: "flex-start",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  fontSize: "sm",
  gap: 3,
  padding: 3.5,
});

const alertStatuses = {
  error: css.class({
    backgroundColor: "$danger-50",
    borderColor: "$danger-200",
    color: "$danger-800",
    _dark: {
      backgroundColor: "$danger-950/40",
      borderColor: "$danger-900",
      color: "$danger-200",
    },
  }),
  info: css.class({
    backgroundColor: "$accent-50",
    borderColor: "$accent-200",
    color: "$accent-900",
    _dark: {
      backgroundColor: "$accent-950/40",
      borderColor: "$accent-900",
      color: "$accent-200",
    },
  }),
  success: css.class({
    backgroundColor: "$success-50",
    borderColor: "$success-200",
    color: "$success-800",
    _dark: {
      backgroundColor: "$success-950/40",
      borderColor: "$success-900",
      color: "$success-200",
    },
  }),
  warning: css.class({
    backgroundColor: "$warning-50",
    borderColor: "$warning-200",
    color: "$warning-900",
    _dark: {
      backgroundColor: "$warning-950/40",
      borderColor: "$warning-900",
      color: "$warning-200",
    },
  }),
} as const;

export type AlertStatus = keyof typeof alertStatuses;

const alertIconClass = css.class({
  flexShrink: 0,
  marginTop: 0.5,
});

const alertTitleClass = css.class({
  fontWeight: "semibold",
  lineHeight: "tight",
});

const alertBodyClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: 1,
});

export const Alert = (props: {
  readonly children?: JsxChild;
  readonly class?: string;
  readonly status?: AlertStatus;
  readonly title?: string;
}) => {
  const status = props.status ?? "info";
  const icon =
    status === "error" ? (
      <IconCircleAlert size={18} />
    ) : status === "success" ? (
      <IconCircleCheck size={18} />
    ) : status === "warning" ? (
      <IconTriangleAlert size={18} />
    ) : (
      <IconInfo size={18} />
    );

  return (
    <div
      class={cx(alertBaseClass, alertStatuses[status], props.class)}
      role={status === "error" || status === "warning" ? "alert" : "status"}
    >
      <span class={alertIconClass}>{icon}</span>
      <div class={alertBodyClass}>
        {props.title !== undefined && (
          <div class={alertTitleClass}>{props.title}</div>
        )}
        {props.children}
      </div>
    </div>
  );
};

const badgeBaseClass = css.class({
  alignItems: "center",
  borderRadius: "full",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: 1,
  lineHeight: "none",
  paddingBlock: 1,
  paddingInline: 2.5,
});

const badgeTones = {
  accent: css.class({
    backgroundColor: "$accent-100",
    color: "$accent-800",
    _dark: {
      backgroundColor: "$accent-950",
      color: "$accent-300",
    },
  }),
  danger: css.class({
    backgroundColor: "$danger-100",
    color: "$danger-800",
    _dark: {
      backgroundColor: "$danger-950",
      color: "$danger-300",
    },
  }),
  neutral: css.class({
    backgroundColor: "$tone-100",
    color: "$tone-700",
    _dark: {
      backgroundColor: "$tone-800",
      color: "$tone-300",
    },
  }),
  success: css.class({
    backgroundColor: "$success-100",
    color: "$success-800",
    _dark: {
      backgroundColor: "$success-950",
      color: "$success-300",
    },
  }),
  warning: css.class({
    backgroundColor: "$warning-100",
    color: "$warning-800",
    _dark: {
      backgroundColor: "$warning-950",
      color: "$warning-300",
    },
  }),
} as const;

export const Badge = (props: {
  readonly children?: JsxChild;
  readonly class?: string;
  readonly tone?: keyof typeof badgeTones;
}) => (
  <span
    class={cx(badgeBaseClass, badgeTones[props.tone ?? "neutral"], props.class)}
  >
    {props.children}
  </span>
);

const spinnerClass = css.class({
  animation: "spin 1s linear infinite",
  display: "inline-flex",
});

export const Spinner = (props: {
  readonly class?: string;
  readonly label?: string;
  readonly size?: number;
}) => (
  <span
    aria-label={props.label ?? "Loading"}
    class={cx(spinnerClass, props.class)}
    role="status"
  >
    <IconLoader size={props.size ?? 18} />
  </span>
);

const emptyStateDefaultClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "dashed",
  borderWidth: "1px",
  color: "$tone-600",
  display: "flex",
  flexDirection: "column",
  gap: 3,
  justifyContent: "center",
  minHeight: "12rem",
  padding: 8,
  textAlign: "center",
  _dark: {
    borderColor: "$tone-800",
    color: "$tone-400",
  },
});

const emptyStateCompactClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "dashed",
  borderWidth: "1px",
  color: "$tone-600",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  padding: 5,
  textAlign: "center",
  _dark: {
    borderColor: "$tone-800",
    color: "$tone-400",
  },
});

const emptyTitleClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

export const EmptyState = (props: {
  readonly action?: JsxChild;
  readonly description?: string;
  readonly size?: "compact" | "default";
  readonly title: string;
  readonly titleAs?: "h2" | "h3" | "p";
}) => {
  const titleAs = props.titleAs ?? "h2";
  const heading =
    titleAs === "h3" ? (
      <h3 class={emptyTitleClass}>{props.title}</h3>
    ) : titleAs === "p" ? (
      <p class={emptyTitleClass}>{props.title}</p>
    ) : (
      <h2 class={emptyTitleClass}>{props.title}</h2>
    );

  return (
    <div
      class={
        props.size === "compact"
          ? emptyStateCompactClass
          : emptyStateDefaultClass
      }
    >
      {heading}
      {props.description !== undefined && <p>{props.description}</p>}
      {props.action}
    </div>
  );
};
