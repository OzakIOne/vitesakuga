/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

const baseButtonClass = css.class({
  alignItems: "center",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  cursor: "pointer",
  display: "inline-flex",
  fontWeight: "medium",
  gap: "2",
  justifyContent: "center",
  lineHeight: "tight",
  textDecoration: "none",
  transitionDuration: "fast",
  transitionProperty: "colors",
  whiteSpace: "nowrap",
  _disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
});

const buttonVariants = {
  danger: css.class({
    backgroundColor: "danger.solid",
    borderColor: "danger.solid",
    color: "white",
    _hover: {
      backgroundColor: "danger.emphasis",
    },
  }),
  ghost: css.class({
    backgroundColor: "transparent",
    borderColor: "transparent",
    color: "fg",
    _hover: {
      backgroundColor: "bg.muted",
    },
  }),
  outline: css.class({
    backgroundColor: "transparent",
    borderColor: "border",
    color: "fg",
    _hover: {
      backgroundColor: "bg.muted",
    },
  }),
  solid: css.class({
    backgroundColor: "accent.solid",
    borderColor: "accent.solid",
    color: "accent.contrast",
    _hover: {
      backgroundColor: "accent.emphasis",
    },
  }),
  subtle: css.class({
    backgroundColor: "bg.muted",
    borderColor: "transparent",
    color: "fg",
    _hover: {
      backgroundColor: "bg.emphasized",
    },
  }),
} as const;

const buttonSizes = {
  lg: css.class({
    fontSize: "md",
    height: "11",
    paddingInline: "5",
  }),
  md: css.class({
    fontSize: "sm",
    height: "10",
    paddingInline: "4",
  }),
  sm: css.class({
    fontSize: "sm",
    height: "8",
    paddingInline: "3",
  }),
  xs: css.class({
    fontSize: "xs",
    height: "7",
    paddingInline: "2.5",
  }),
} as const;

export type ButtonVariant = keyof typeof buttonVariants;
export type ButtonSize = keyof typeof buttonSizes;

export type ButtonProps = {
  readonly "aria-label"?: string;
  readonly children?: JsxChild;
  readonly class?: string;
  readonly disabled?: boolean | (() => boolean);
  readonly form?: string;
  readonly onClick?: (event: MouseEvent) => void;
  readonly size?: ButtonSize;
  readonly title?: string;
  readonly type?: "button" | "submit" | "reset";
  readonly variant?: ButtonVariant;
};

export const Button = (props: ButtonProps) => {
  const { children, class: className, size, type, variant, ...rest } = props;
  return (
    <button
      {...rest}
      class={cx(
        baseButtonClass,
        buttonVariants[variant ?? "solid"],
        buttonSizes[size ?? "md"],
        className,
      )}
      type={type ?? "button"}
    >
      {children}
    </button>
  );
};

const iconButtonSizes = {
  md: css.class({
    height: "9",
    padding: "0",
    width: "9",
  }),
  sm: css.class({
    height: "8",
    padding: "0",
    width: "8",
  }),
  xs: css.class({
    height: "7",
    padding: "0",
    width: "7",
  }),
} as const;

export const IconButton = (
  props: Omit<ButtonProps, "size"> & {
    readonly "aria-label": string;
    readonly size?: keyof typeof iconButtonSizes;
  },
) => {
  const {
    children,
    class: className,
    size,
    title,
    type,
    variant,
    ...rest
  } = props;
  return (
    <button
      {...rest}
      class={cx(
        baseButtonClass,
        buttonVariants[variant ?? "ghost"],
        iconButtonSizes[size ?? "sm"],
        className,
      )}
      title={title ?? props["aria-label"]}
      type={type ?? "button"}
    >
      {children}
    </button>
  );
};
