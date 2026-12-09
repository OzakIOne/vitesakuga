import { Checkbox as ArkCheckbox, Field as ArkField } from "@ark-ui/react";
import * as React from "react";
import { LuCheck } from "react-icons/lu";
import { css } from "src/styles/css";

import {
  classToken,
  cx,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

const fieldRootClass = css.class({
  display: "flex",
  width: "full",
  flexDirection: "column",
  gap: 1.5,
});

const fieldLabelClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
  color: "$tone-800",
  _dark: { color: "$tone-200" },
});

const fieldRequiredIndicatorClass = css.class({
  color: "$danger-500",
});

const fieldHelperTextClass = css.class({
  fontSize: "xs",
  lineHeight: "1rem",
  color: "$tone-600",
  _dark: { color: "$tone-400" },
});

const fieldErrorTextClass = css.class({
  fontSize: "xs",
  lineHeight: "1rem",
  color: "$danger-600",
  _dark: { color: "$danger-400" },
});

export const Field = {
  Root: (
    props: React.ComponentProps<typeof ArkField.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkField.Root
        className={cx(fieldRootClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkField.Root>)}
      />
    );
  },
  Label: (
    props: React.ComponentProps<typeof ArkField.Label> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkField.Label
        className={cx(fieldLabelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkField.Label>)}
      />
    );
  },
  RequiredIndicator: (
    props: React.ComponentProps<typeof ArkField.RequiredIndicator> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkField.RequiredIndicator
        className={cx(fieldRequiredIndicatorClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkField.RequiredIndicator>)}
      />
    );
  },
  HelperText: (
    props: React.ComponentProps<typeof ArkField.HelperText> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkField.HelperText
        className={cx(fieldHelperTextClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkField.HelperText>)}
      />
    );
  },
  ErrorText: (
    props: React.ComponentProps<typeof ArkField.ErrorText> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkField.ErrorText
        className={cx(fieldErrorTextClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkField.ErrorText>)}
      />
    );
  },
};

type InputSize = "xs" | "sm" | "md" | "lg";

export const INPUT_SIZES = {
  xs: css.class({
    height: 7,
    paddingInline: 2,
    fontSize: "xs",
    lineHeight: "1rem",
  }),
  sm: css.class({
    height: 8,
    paddingInline: 2.5,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
  md: css.class({
    height: 10,
    paddingInline: 3,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
  lg: css.class({
    height: 12,
    paddingInline: 4,
    fontSize: "base",
    lineHeight: "1.5rem",
  }),
} satisfies Record<InputSize, string>;

export const INPUT_BASE = css.class({
  width: "full",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  color: "$tone-900",
  boxShadow: "sm",
  transition: "colors",
  _placeholder: { color: "$tone-400" },
  _focus: {
    borderColor: "$accent-500",
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/30",
  },
  _disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  _dark: {
    borderColor: "$tone-600",
    backgroundColor: "$tone-800",
    color: "$tone-100",
  },
});

const textareaClass = css.class({
  minHeight: 20,
  resize: "vertical",
  paddingInline: 3,
  paddingBlock: 2,
});

const inputGroupClass = css.class({
  position: "relative",
  display: "flex",
  width: "full",
  alignItems: "center",
});

const inputGroupStartPaddingClass = css.class({
  paddingInlineStart: 10,
});

const inputGroupEndPaddingClass = css.class({
  paddingInlineEnd: 10,
});

const inputGroupStartElementClass = css.class({
  color: "$tone-500",
  pointerEvents: "none",
  position: "absolute",
  insetInlineStart: 3,
  top: "50%",
  zIndex: "10",
  transform: "translateY(-50%)",
});

const inputGroupEndElementClass = css.class({
  position: "absolute",
  insetInlineEnd: 2,
  top: "50%",
  zIndex: "10",
  transform: "translateY(-50%)",
});

const checkboxRootClass = css.class({
  display: "inline-flex",
  cursor: "pointer",
  alignItems: "center",
  gap: 2,
});

const checkboxControlClass = css.class({
  display: "flex",
  height: 4,
  width: 4,
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "sm",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  transition: "colors",
  _groupHover: { borderColor: "$tone-400" },
  _checked: {
    borderColor: "$accent-600",
    backgroundColor: "$accent-600",
  },
  _dark: {
    borderColor: "$tone-600",
    backgroundColor: "$tone-800",
    _groupHover: { borderColor: "$tone-500" },
    _checked: {
      borderColor: "$accent-600",
      backgroundColor: "$accent-600",
    },
  },
});

const checkboxIndicatorClass = css.class({
  color: "$white",
});

const checkboxCheckIconClass = css.class({
  height: 3,
  width: 3,
});

const checkboxLabelClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
});

type InputProps = {
  size?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> &
  ChakraStyleProps;

export function Input({ size = "md", ...props }: InputProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <ArkField.Input
      className={cx(INPUT_BASE, classToken(INPUT_SIZES, size, "md"), className)}
      style={style}
      {...(rest as React.ComponentProps<typeof ArkField.Input>)}
    />
  );
}

type TextareaProps = {
  // React 19 ref-as-prop: the composer needs the element for caret math.
  ref?: React.Ref<HTMLTextAreaElement>;
} & React.TextareaHTMLAttributes<HTMLTextAreaElement> &
  ChakraStyleProps;

export function Textarea(props: TextareaProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <ArkField.Textarea
      className={cx(INPUT_BASE, textareaClass, className)}
      style={style}
      {...(rest as React.ComponentProps<typeof ArkField.Textarea>)}
    />
  );
}

type InputGroupProps = {
  startElement?: React.ReactNode;
  endElement?: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  ChakraStyleProps;

export function InputGroup({
  startElement,
  endElement,
  children,
  ...props
}: InputGroupProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: InputGroup renders a single child element, so Children.only guarantees the result is a React element with className support.
  const child = React.Children.only(children) as React.ReactElement<{
    className?: string;
  }>;
  const childWithPadding = React.cloneElement(child, {
    className: cx(
      child.props.className,
      startElement ? inputGroupStartPaddingClass : undefined,
      endElement ? inputGroupEndPaddingClass : undefined,
    ),
  });
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <div
      className={cx(inputGroupClass, className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLDivElement>)}
    >
      {startElement && (
        <span className={inputGroupStartElementClass}>{startElement}</span>
      )}
      {childWithPadding}
      {endElement && (
        <span className={inputGroupEndElementClass}>{endElement}</span>
      )}
    </div>
  );
}

export const Checkbox = {
  Root: (
    props: React.ComponentProps<typeof ArkCheckbox.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkCheckbox.Root
        className={cx("group", checkboxRootClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCheckbox.Root>)}
      />
    );
  },
  HiddenInput: ArkCheckbox.HiddenInput,
  Control: (
    props: React.ComponentProps<typeof ArkCheckbox.Control> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkCheckbox.Control
        className={cx(checkboxControlClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCheckbox.Control>)}
      />
    );
  },
  Indicator: (props: React.ComponentProps<typeof ArkCheckbox.Indicator>) => (
    <ArkCheckbox.Indicator className={checkboxIndicatorClass} {...props}>
      <LuCheck className={checkboxCheckIconClass} />
    </ArkCheckbox.Indicator>
  ),
  Label: (
    props: React.ComponentProps<typeof ArkCheckbox.Label> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkCheckbox.Label
        className={cx(checkboxLabelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCheckbox.Label>)}
      />
    );
  },
};
