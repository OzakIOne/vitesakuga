import { NumberInput as ArkNumberInput } from "@ark-ui/react";
import * as React from "react";
import { LuChevronDown, LuChevronUp } from "react-icons/lu";
import { css } from "src/styles/css";

import { cx, useChakraProps, type ChakraStyleProps } from "./ui-utils";

const TRIGGER_BASE = css.class({
  display: "flex",
  width: 9,
  cursor: "pointer",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  color: "$tone-500",
  boxShadow: "sm",
  transition: "colors",
  _hover: { backgroundColor: "$tone-100" },
  _focusVisible: {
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
    _hover: { backgroundColor: "$tone-700" },
  },
});

const rootClass = css.class({
  width: "full",
});

const labelClass = css.class({
  marginBottom: 1,
  display: "block",
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
  color: "$tone-800",
  _dark: { color: "$tone-200" },
});

const controlClass = css.class({
  display: "flex",
  alignItems: "stretch",
  gap: 1,
});

const inputClass = css.class({
  minWidth: 0,
  flex: "1 1 0%",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  paddingInline: 3,
  paddingBlock: 2,
  fontSize: "sm",
  lineHeight: "1.25rem",
  color: "$tone-900",
  boxShadow: "sm",
  transition: "colors",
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

export const NumberInput = {
  Root: (
    props: React.ComponentProps<typeof ArkNumberInput.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.Root
        className={cx(rootClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkNumberInput.Root>)}
      />
    );
  },
  Label: (
    props: React.ComponentProps<typeof ArkNumberInput.Label> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.Label
        className={cx(labelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkNumberInput.Label>)}
      />
    );
  },
  Control: (
    props: React.ComponentProps<typeof ArkNumberInput.Control> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.Control
        className={cx(controlClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkNumberInput.Control>)}
      />
    );
  },
  Input: (
    props: React.ComponentProps<typeof ArkNumberInput.Input> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.Input
        className={cx(inputClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkNumberInput.Input>)}
      />
    );
  },
  IncrementTrigger: (
    props: React.ComponentProps<typeof ArkNumberInput.IncrementTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.IncrementTrigger
        className={cx(TRIGGER_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<
          typeof ArkNumberInput.IncrementTrigger
        >)}
      >
        {props.children ?? <LuChevronUp />}
      </ArkNumberInput.IncrementTrigger>
    );
  },
  DecrementTrigger: (
    props: React.ComponentProps<typeof ArkNumberInput.DecrementTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkNumberInput.DecrementTrigger
        className={cx(TRIGGER_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<
          typeof ArkNumberInput.DecrementTrigger
        >)}
      >
        {props.children ?? <LuChevronDown />}
      </ArkNumberInput.DecrementTrigger>
    );
  },
};
