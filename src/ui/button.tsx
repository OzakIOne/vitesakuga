/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { Predicate } from "effect";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import { srOnlyClass } from "src/styles/primitives";

import { IconLoader, IconX } from "./icons";

const baseButtonClass = css.class({
  alignItems: "center",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  cursor: "pointer",
  display: "inline-flex",
  fontWeight: "medium",
  gap: 2,
  justifyContent: "center",
  lineHeight: "tight",
  textDecoration: "none",
  transition: "colors",
  whiteSpace: "nowrap",
  _focusVisible: {
    outlineColor: "$accent-500/50",
    outlineOffset: "2px",
    outlineStyle: "solid",
    outlineWidth: "2px",
  },
  _disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
});

const roundedFullClass = css.class({
  borderRadius: "full",
});

const buttonVariants = {
  danger: css.class({
    backgroundColor: "$danger-600",
    borderColor: "$danger-600",
    color: "$white",
    _hover: {
      backgroundColor: "$danger-700",
      borderColor: "$danger-700",
    },
    _dark: {
      backgroundColor: "$danger-600",
      borderColor: "$danger-600",
      _hover: {
        backgroundColor: "$danger-500",
        borderColor: "$danger-500",
      },
    },
  }),
  ghost: css.class({
    backgroundColor: "transparent",
    borderColor: "transparent",
    color: "$tone-700",
    _hover: {
      backgroundColor: "$tone-100",
      color: "$tone-950",
    },
    _dark: {
      color: "$tone-300",
      _hover: {
        backgroundColor: "$tone-800",
        color: "$white",
      },
    },
  }),
  outline: css.class({
    backgroundColor: "transparent",
    borderColor: "$tone-300",
    color: "$tone-800",
    _hover: {
      backgroundColor: "$tone-100",
      color: "$tone-950",
    },
    _dark: {
      borderColor: "$tone-700",
      color: "$tone-200",
      _hover: {
        backgroundColor: "$tone-800",
        color: "$white",
      },
    },
  }),
  solid: css.class({
    backgroundColor: "$accent-600",
    borderColor: "$accent-600",
    color: "$white",
    _hover: {
      backgroundColor: "$accent-700",
      borderColor: "$accent-700",
    },
    _dark: {
      backgroundColor: "$accent-500",
      borderColor: "$accent-500",
      color: "$white",
      _hover: {
        backgroundColor: "$accent-400",
        borderColor: "$accent-400",
      },
    },
  }),
  subtle: css.class({
    backgroundColor: "$tone-100",
    borderColor: "transparent",
    color: "$tone-800",
    _hover: {
      backgroundColor: "$tone-200",
      color: "$tone-950",
    },
    _dark: {
      backgroundColor: "$tone-800",
      color: "$tone-200",
      _hover: {
        backgroundColor: "$tone-700",
        color: "$white",
      },
    },
  }),
} as const;

const buttonSizes = {
  lg: css.class({
    fontSize: "base",
    height: 12,
    paddingInline: 5,
  }),
  md: css.class({
    fontSize: "sm",
    height: 10,
    paddingInline: 4,
  }),
  sm: css.class({
    fontSize: "sm",
    height: 8,
    paddingInline: 3,
  }),
  xs: css.class({
    fontSize: "xs",
    height: 7,
    paddingInline: 2.5,
  }),
} as const;

const spinnerInlineClass = css.class({
  animation: "spin 1s linear infinite",
  display: "inline-flex",
});

type ButtonVariant = keyof typeof buttonVariants;
type ButtonSize = keyof typeof buttonSizes;

export type ButtonProps = {
  readonly "aria-controls"?: string;
  readonly "aria-current"?:
    | "page"
    | "step"
    | "location"
    | "date"
    | "time"
    | "true"
    | "false"
    | (() => "page" | undefined);
  readonly "aria-expanded"?: boolean | (() => boolean);
  readonly "aria-label"?: string;
  readonly "aria-pressed"?: boolean | (() => boolean);
  readonly children?: JsxChild;
  readonly class?: string;
  readonly disabled?: boolean | (() => boolean);
  readonly form?: string;
  readonly loading?: boolean | (() => boolean);
  readonly loadingText?: string;
  readonly onClick?: (event: MouseEvent) => void;
  readonly rounded?: "full" | "md";
  readonly size?: ButtonSize;
  readonly title?: string;
  readonly type?: "button" | "submit" | "reset";
  readonly variant?: ButtonVariant;
};

const readBool = (value: boolean | (() => boolean) | undefined): boolean =>
  Predicate.isFunction(value) ? value() : Boolean(value);

const ariaState = (value: boolean | (() => boolean) | undefined) =>
  value === undefined ? undefined : () => (readBool(value) ? "true" : "false");

export const Button = (props: ButtonProps) => {
  const {
    children,
    class: className,
    disabled,
    loading,
    loadingText,
    rounded,
    size,
    type,
    variant,
    ...rest
  } = props;

  const isLoading = () => readBool(loading);
  const isDisabled = () => readBool(disabled) || isLoading();

  return (
    <button
      {...rest}
      aria-expanded={ariaState(props["aria-expanded"])}
      aria-pressed={ariaState(props["aria-pressed"])}
      aria-busy={
        loading !== undefined
          ? () => (isLoading() ? "true" : "false")
          : undefined
      }
      class={cx(
        baseButtonClass,
        buttonVariants[variant ?? "solid"],
        buttonSizes[size ?? "md"],
        rounded === "full" && roundedFullClass,
        className,
      )}
      disabled={
        disabled !== undefined || loading !== undefined ? isDisabled : undefined
      }
      type={type ?? "button"}
    >
      {loading !== undefined
        ? () =>
            isLoading() ? (
              <>
                <span class={spinnerInlineClass}>
                  <IconLoader size={14} />
                </span>
                <span class={srOnlyClass}>Loading: </span>
                {loadingText ?? children}
              </>
            ) : (
              children
            )
        : children}
    </button>
  );
};

const iconButtonSizes = {
  lg: css.class({
    height: 10,
    padding: 0,
    width: 10,
  }),
  md: css.class({
    height: 9,
    padding: 0,
    width: 9,
  }),
  sm: css.class({
    height: 8,
    padding: 0,
    width: 8,
  }),
  xs: css.class({
    height: 7,
    padding: 0,
    width: 7,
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
    rounded,
    size,
    title,
    type,
    variant,
    ...rest
  } = props;
  return (
    <button
      {...rest}
      aria-expanded={ariaState(props["aria-expanded"])}
      aria-pressed={ariaState(props["aria-pressed"])}
      class={cx(
        baseButtonClass,
        buttonVariants[variant ?? "ghost"],
        iconButtonSizes[size ?? "sm"],
        rounded === "full" && roundedFullClass,
        className,
      )}
      title={title ?? props["aria-label"]}
      type={type ?? "button"}
    >
      {children}
    </button>
  );
};

export const CloseButton = (props: {
  readonly "aria-label"?: string;
  readonly class?: string;
  readonly onClick?: (event: MouseEvent) => void;
  readonly size?: keyof typeof iconButtonSizes;
}) => (
  <IconButton
    aria-label={props["aria-label"] ?? "Close"}
    {...(props.class !== undefined ? { class: props.class } : {})}
    {...(props.onClick !== undefined ? { onClick: props.onClick } : {})}
    size={props.size ?? "sm"}
    variant="ghost"
  >
    <IconX size={16} />
  </IconButton>
);
