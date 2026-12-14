/** @jsxImportSource @sigil/jsx */
import type { JsxChild } from "@sigil/jsx/jsx-runtime";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

const fieldRootClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1.5,
  width: "full",
});

const fieldLabelClass = css.class({
  color: "$tone-800",
  fontSize: "sm",
  fontWeight: "medium",
  _dark: {
    color: "$tone-200",
  },
});

const fieldHelperClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const fieldErrorClass = css.class({
  color: "$danger-600",
  fontSize: "xs",
  _dark: {
    color: "$danger-400",
  },
});

const inputBaseClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-300",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  fontSize: "sm",
  minHeight: 10,
  paddingBlock: 2,
  paddingInline: 3,
  transition: "colors",
  width: "full",
  _placeholder: {
    color: "$tone-400",
  },
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-700",
    color: "$tone-100",
    _placeholder: {
      color: "$tone-500",
    },
  },
  _disabled: {
    cursor: "not-allowed",
    opacity: 0.6,
  },
  _focusVisible: {
    borderColor: "$accent-500",
    outlineColor: "$accent-500/40",
    outlineStyle: "solid",
    outlineWidth: "2px",
  },
});

const textareaClass = css.class({
  minHeight: 24,
  resize: "vertical",
});

export const Field = (props: {
  readonly children?: JsxChild;
  readonly class?: string;
  readonly error?: string | undefined | (() => string | undefined);
  readonly helper?: string;
  readonly htmlFor?: string;
  readonly label?: string;
  readonly required?: boolean;
}) => (
  <div class={cx(fieldRootClass, props.class)}>
    {props.label !== undefined && (
      <label class={fieldLabelClass} for={props.htmlFor}>
        {props.label}
        {props.required ? " *" : ""}
      </label>
    )}
    {props.children}
    {props.helper !== undefined && (
      <span
        class={fieldHelperClass}
        id={props.htmlFor !== undefined ? `${props.htmlFor}-helper` : undefined}
      >
        {props.helper}
      </span>
    )}
    {props.error !== undefined && (
      <span
        class={fieldErrorClass}
        id={props.htmlFor !== undefined ? `${props.htmlFor}-error` : undefined}
        role="alert"
      >
        {props.error}
      </span>
    )}
  </div>
);

export const Input = (props: {
  readonly "aria-describedby"?: string;
  readonly "aria-invalid"?: boolean | (() => boolean);
  readonly "aria-label"?: string;
  readonly autocomplete?: string;
  readonly class?: string;
  readonly disabled?: boolean | (() => boolean);
  readonly id?: string;
  readonly max?: number | string;
  readonly min?: number | string;
  readonly name?: string;
  readonly onBlur?: (event: FocusEvent) => void;
  readonly onFocus?: (event: FocusEvent) => void;
  readonly onInput?: (event: InputEvent) => void;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly placeholder?: string;
  readonly readonly?: boolean;
  readonly required?: boolean;
  readonly step?: number | string;
  readonly type?: string;
  readonly value?: string | number | (() => string | number);
}) => {
  const { class: className, type, ...rest } = props;
  return (
    <input
      {...rest}
      class={cx(inputBaseClass, className)}
      type={type ?? "text"}
    />
  );
};

export const Textarea = (props: {
  readonly "aria-describedby"?: string;
  readonly "aria-invalid"?: boolean | (() => boolean);
  readonly "aria-label"?: string;
  readonly class?: string;
  readonly disabled?: boolean | (() => boolean);
  readonly id?: string;
  readonly name?: string;
  readonly onBlur?: (event: FocusEvent) => void;
  readonly onInput?: (event: InputEvent) => void;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly placeholder?: string;
  readonly ref?: (element: HTMLElement) => void;
  readonly required?: boolean;
  readonly rows?: number;
  readonly value?: string | (() => string);
}) => {
  const { class: className, rows, ...rest } = props;
  return (
    <textarea
      {...rest}
      class={cx(inputBaseClass, textareaClass, className)}
      rows={rows ?? 4}
    />
  );
};

export const Select = (props: {
  readonly "aria-label"?: string;
  readonly children?: JsxChild;
  readonly class?: string;
  readonly disabled?: boolean | (() => boolean);
  readonly id?: string;
  readonly name?: string;
  readonly onChange?: (event: Event) => void;
  readonly value?: string | (() => string);
}) => {
  const { children, class: className, ...rest } = props;
  return (
    <select {...rest} class={cx(inputBaseClass, className)}>
      {children}
    </select>
  );
};
