"use client";

import { PasswordInput as ArkPasswordInput } from "@ark-ui/react/password-input";
import { passwordStrength } from "check-password-strength";
import * as React from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { PASSWORD_STRENGTH_OPTIONS } from "src/lib/auth/password-policy";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";

import { INPUT_BASE, INPUT_SIZES } from "./field";
import { cx } from "./ui-utils";

const passwordRootClass = css.class({
  position: "relative",
  width: "full",
});

const passwordInputEndPaddingClass = css.class({
  paddingInlineEnd: 10,
});

const visibilityTriggerClass = css.class({
  color: "$tone-700",
  position: "absolute",
  top: "50%",
  right: 1,
  display: "flex",
  height: 8,
  width: 8,
  transform: "translateY(-50%)",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "md",
  transition: "colors",
  _hover: { backgroundColor: "$tone-100" },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$tone-400/40",
    outlineOffset: "2px",
  },
  _disabled: {
    pointerEvents: "none",
    opacity: 0.5,
  },
  _dark: {
    color: "$tone-300",
    _hover: { backgroundColor: "$tone-700" },
  },
});

const strengthMeterClass = css.class({
  display: "flex",
  width: "full",
  flexDirection: "column",
  gap: 1,
});

const strengthBarClass = css.class({
  display: "flex",
  width: "full",
  gap: 1,
});

const strengthSegmentBaseClass = css.class({
  height: 1,
  flex: "1 1 0%",
  borderRadius: "sm",
});

const strengthSegmentEmptyClass = css.class({
  backgroundColor: "$tone-200",
  _dark: { backgroundColor: "$tone-700" },
});

const strengthLowClass = css.class({
  backgroundColor: "$danger-500",
});

const strengthMediumClass = css.class({
  backgroundColor: "$warning-500",
});

const strengthHighClass = css.class({
  backgroundColor: "$success-500",
});

const strengthLabelClass = css.class({
  fontSize: "xs",
  lineHeight: "1rem",
});

type PasswordVisibilityProps = {
  defaultVisible?: boolean;
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  visibilityIcon?: { on: React.ReactNode; off: React.ReactNode };
};

export type PasswordInputProps = {
  ref?: React.Ref<HTMLInputElement>;
  rootProps?: React.HTMLAttributes<HTMLDivElement>;
  /** Marks the input as invalid (sets `aria-invalid` and `data-invalid`). */
  invalid?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "type"> &
  PasswordVisibilityProps;

export function PasswordInput({ ref, ...props }: PasswordInputProps) {
  const {
    rootProps,
    defaultVisible,
    visible: visibleProp,
    onVisibleChange,
    visibilityIcon = { off: <LuEyeOff />, on: <LuEye /> },
    autoComplete,
    className,
    disabled,
    invalid,
    readOnly,
    required,
    ...rest
  } = props;

  // SAFETY: rootProps are pre-typed Ark props spread onto the Root; autoComplete
  // narrows the caller-provided string to the only values Ark accepts.
  return (
    <ArkPasswordInput.Root
      {...(rootProps as React.ComponentProps<typeof ArkPasswordInput.Root>)}
      autoComplete={
        autoComplete as "current-password" | "new-password" | undefined
      }
      className={cx(passwordRootClass, rootProps?.className)}
      defaultVisible={defaultVisible}
      disabled={disabled}
      invalid={invalid}
      onVisibilityChange={
        onVisibleChange ? ({ visible }) => onVisibleChange(visible) : undefined
      }
      readOnly={readOnly}
      required={required}
      visible={visibleProp}
    >
      <ArkPasswordInput.Control>
        <ArkPasswordInput.Input
          {...rest}
          className={cx(
            INPUT_BASE,
            INPUT_SIZES["md"],
            passwordInputEndPaddingClass,
            className,
          )}
          ref={ref}
        />
        <ArkPasswordInput.VisibilityTrigger
          aria-label="Toggle password visibility"
          className={visibilityTriggerClass}
        >
          <ArkPasswordInput.Indicator fallback={visibilityIcon.on}>
            {visibilityIcon.off}
          </ArkPasswordInput.Indicator>
        </ArkPasswordInput.VisibilityTrigger>
      </ArkPasswordInput.Control>
    </ArkPasswordInput.Root>
  );
}

/**
 * Invisible account identifier for password-only forms (change password,
 * confirmation dialogs). Chromium's password-form heuristics expect every
 * password form to include a username field; see
 * https://www.chromium.org/developers/design-documents/create-amazing-password-forms/
 */
export function HiddenUsernameField({
  name = "username",
  value,
}: {
  name?: string;
  /** Account identifier (email or username) known by the caller, if any. */
  value?: string;
}) {
  return (
    <input
      autoComplete="username"
      hidden
      name={name}
      readOnly
      tabIndex={-1}
      type="text"
      value={value ?? ""}
    />
  );
}

const STRENGTH_OPTIONS = PASSWORD_STRENGTH_OPTIONS;
export type PasswordStrengthResult = {
  /** 0 for an empty password, otherwise 1 (weak) to 4 (strong). */
  score: number;
  level: string;
};

export function getPasswordStrength(password: string): PasswordStrengthResult {
  if (password.length === 0) {
    return { score: 0, level: "weak" };
  }
  const { id, value } = passwordStrength(password, STRENGTH_OPTIONS);
  return { score: id + 1, level: value };
}

type PasswordStrengthMeterProps = {
  ref?: React.Ref<HTMLDivElement>;
  max?: number;
  value: number;
  /** Overrides the computed label (e.g. a specific tier name). */
  label?: string;
} & React.HTMLAttributes<HTMLDivElement>;

export function PasswordStrengthMeter({
  ref,
  ...props
}: PasswordStrengthMeterProps) {
  const { max = 4, value, label, className, ...rest } = props;
  const percent = (value / max) * 100;
  const { colorClass, label: defaultLabel } = getColorPalette(percent);
  const accessibleLabel = label ?? defaultLabel;

  return (
    <div className={cx(strengthMeterClass, className)} ref={ref} {...rest}>
      <meter
        aria-label={`Password strength: ${accessibleLabel}`}
        aria-valuetext={accessibleLabel}
        className={srOnlyClass}
        low={max * 0.33}
        max={max}
        optimum={max}
        value={value}
      />
      <div aria-hidden="true" className={strengthBarClass}>
        {Array.from({ length: max }).map((_, index) => (
          <div
            className={cx(
              strengthSegmentBaseClass,
              index < value ? colorClass : strengthSegmentEmptyClass,
            )}
            key={index}
          />
        ))}
      </div>
      {label && <div className={strengthLabelClass}>{accessibleLabel}</div>}
    </div>
  );
}

function getColorPalette(percent: number) {
  if (percent < 33) {
    return { colorClass: strengthLowClass, label: "Low" };
  }
  if (percent < 66) {
    return { colorClass: strengthMediumClass, label: "Medium" };
  }
  return { colorClass: strengthHighClass, label: "High" };
}
