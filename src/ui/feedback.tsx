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
  gap: "3",
  padding: "3.5",
});

const alertStatuses = {
  error: css.class({
    backgroundColor: "danger.subtle",
    borderColor: "danger.muted",
    color: "danger.fg",
  }),
  info: css.class({
    backgroundColor: "accent.subtle",
    borderColor: "accent.muted",
    color: "fg",
  }),
  success: css.class({
    backgroundColor: "success.subtle",
    borderColor: "success.muted",
    color: "success.fg",
  }),
  warning: css.class({
    backgroundColor: "warning.subtle",
    borderColor: "warning.muted",
    color: "warning.fg",
  }),
} as const;

export type AlertStatus = keyof typeof alertStatuses;

const alertTitleClass = css.class({
  fontWeight: "semibold",
  lineHeight: "tight",
});

const alertBodyClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: "1",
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
      <span>{icon}</span>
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
  gap: "1",
  lineHeight: "none",
  paddingBlock: "1",
  paddingInline: "2.5",
});

const badgeTones = {
  accent: css.class({
    backgroundColor: "accent.subtle",
    color: "accent.fg",
  }),
  danger: css.class({
    backgroundColor: "danger.subtle",
    color: "danger.fg",
  }),
  neutral: css.class({
    backgroundColor: "bg.muted",
    color: "fg.muted",
  }),
  success: css.class({
    backgroundColor: "success.subtle",
    color: "success.fg",
  }),
  warning: css.class({
    backgroundColor: "warning.subtle",
    color: "warning.fg",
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
  animation: "spin",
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

const emptyStateClass = css.class({
  alignItems: "center",
  borderColor: "border.subtle",
  borderRadius: "lg",
  borderStyle: "dashed",
  borderWidth: "1px",
  color: "fg.muted",
  display: "flex",
  flexDirection: "column",
  gap: "3",
  padding: "8",
  textAlign: "center",
});

const emptyTitleClass = css.class({
  color: "fg",
  fontSize: "lg",
  fontWeight: "semibold",
});

export const EmptyState = (props: {
  readonly action?: JsxChild;
  readonly description?: string;
  readonly title: string;
}) => (
  <div class={emptyStateClass}>
    <h2 class={emptyTitleClass}>{props.title}</h2>
    {props.description !== undefined && <p>{props.description}</p>}
    {props.action}
  </div>
);
