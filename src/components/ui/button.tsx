import * as React from "react";
import { LuX } from "react-icons/lu";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";

import {
  PALETTE_GHOST,
  PALETTE_OUTLINE,
  PALETTE_SOLID,
  PALETTE_SUBTLE,
  type Palette,
} from "./palette";
import {
  classToken,
  cx,
  Slot,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

type Variant = "solid" | "outline" | "ghost" | "subtle";

type Size = "xs" | "sm" | "md" | "lg";

const SIZES = {
  xs: css.class({
    height: 6,
    paddingInline: 2,
    fontSize: "xs",
    lineHeight: "1rem",
  }),
  sm: css.class({
    height: 8,
    paddingInline: 3,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
  md: css.class({
    height: 10,
    paddingInline: 4,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
  lg: css.class({
    height: 12,
    paddingInline: 5,
    fontSize: "base",
    lineHeight: "1.5rem",
  }),
} satisfies Record<Size, string>;

const ICON_SIZES = {
  xs: css.class({ height: 6, width: 6, fontSize: "xs", lineHeight: "1rem" }),
  sm: css.class({
    height: 8,
    width: 8,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
  md: css.class({
    height: 10,
    width: 10,
    fontSize: "base",
    lineHeight: "1.5rem",
  }),
  lg: css.class({
    height: 12,
    width: 12,
    fontSize: "lg",
    lineHeight: "1.75rem",
  }),
} satisfies Record<Size, string>;

const BASE = css.class({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  borderRadius: "md",
  fontWeight: "medium",
  whiteSpace: "nowrap",
  userSelect: "none",
  transition: "colors",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineOffset: "2px",
  },
  _disabled: {
    pointerEvents: "none",
    opacity: 0.5,
  },
});

const spinnerBaseClass = css.class({
  display: "inline-block",
  flexShrink: 0,
  animation: "spin 1s linear infinite",
  borderRadius: "full",
  borderStyle: "solid",
  borderColor: "currentColor",
  borderTopColor: "transparent",
});

const SPINNER_SIZES = {
  xs: css.class({ height: 3, width: 3, borderWidth: "1px" }),
  md: css.class({ height: 4, width: 4, borderWidth: "2px" }),
  lg: css.class({ height: 8, width: 8, borderWidth: "4px" }),
};

export type ButtonProps = {
  variant?: Variant;
  colorScheme?: Palette;
  colorPalette?: Palette;
  size?: string;
  loading?: boolean;
  loadingText?: string;
  asChild?: boolean;
  type?: "button" | "submit" | "reset";
  ref?: React.Ref<HTMLButtonElement>;
} & React.ButtonHTMLAttributes<HTMLButtonElement> &
  ChakraStyleProps;

function buttonClasses({
  variant = "solid",
  colorScheme,
  colorPalette,
  size = "md",
}: {
  variant: Variant | undefined;
  colorScheme: Palette | undefined;
  colorPalette: Palette | undefined;
  size: string | undefined;
}): string {
  const palette = colorPalette ?? colorScheme ?? "gray";
  const variantClasses = {
    solid: PALETTE_SOLID[palette],
    outline: PALETTE_OUTLINE[palette],
    ghost: PALETTE_GHOST[palette],
    subtle: PALETTE_SUBTLE[palette],
  }[variant];
  return cx(BASE, classToken(SIZES, size, "md"), variantClasses);
}

function Spinner({ size = "sm" }: { size?: string }) {
  const sizeClass =
    size === "xs"
      ? SPINNER_SIZES.xs
      : size === "lg"
        ? SPINNER_SIZES.lg
        : SPINNER_SIZES.md;
  return (
    <span aria-hidden="true" className={cx(spinnerBaseClass, sizeClass)} />
  );
}

export function Button({
  variant,
  colorScheme,
  colorPalette,
  size = "md",
  loading = false,
  loadingText,
  asChild = false,
  disabled,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const { className, style, rest } = useChakraProps(props);
  const classes = cx(
    buttonClasses({ colorPalette, colorScheme, size, variant }),
    className,
  );
  const isDisabled = disabled || loading;
  const content = loading ? (
    <>
      <Spinner size={size} />
      {!loadingText && <span className={srOnlyClass}>Loading: </span>}
      {loadingText ?? children}
    </>
  ) : (
    children
  );
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };

  if (asChild) {
    // SAFETY: useChakraProps strips Chakra style props into className/style; children is rendered by a Slot that accepts any React element.
    return (
      <Slot
        aria-busy={loading || undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        className={classes}
        data-loading={loading ? "" : undefined}
        onClick={handleClick}
        style={style}
        {...rest}
      >
        {children as React.ReactElement}
      </Slot>
    );
  }

  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <button
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      className={classes}
      disabled={disabled}
      onClick={handleClick}
      style={style}
      type="button"
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  );
}

export function IconButton({
  size = "md",
  variant = "solid",
  colorScheme,
  colorPalette,
  loading = false,
  disabled,
  onClick,
  "aria-label": ariaLabel,
  children,
  ...props
}: ButtonProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: colorScheme/colorPalette are both the Palette union and default to "gray", keeping the key within the palette class maps.
  const palette = (colorScheme ?? colorPalette ?? "gray") as Palette;
  const variantClasses = {
    solid: PALETTE_SOLID[palette],
    outline: PALETTE_OUTLINE[palette],
    ghost: PALETTE_GHOST[palette],
    subtle: PALETTE_SUBTLE[palette],
  }[variant];
  const isDisabled = disabled || loading;
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <button
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      aria-label={ariaLabel}
      className={cx(
        BASE,
        classToken(ICON_SIZES, size, "md"),
        variantClasses,
        className,
      )}
      disabled={disabled}
      onClick={handleClick}
      style={style}
      type="button"
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {loading ? <Spinner size={size} /> : children}
    </button>
  );
}

export function CloseButton({
  size = "md",
  "aria-label": ariaLabel = "Close",
  ...props
}: ButtonProps) {
  return (
    <IconButton aria-label={ariaLabel} size={size} variant="ghost" {...props}>
      <LuX />
    </IconButton>
  );
}
