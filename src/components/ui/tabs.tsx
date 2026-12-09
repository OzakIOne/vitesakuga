import { Tabs as ArkTabs } from "@ark-ui/react";
import * as React from "react";
import { css } from "src/styles/css";

import { cx, useChakraProps, type ChakraStyleProps } from "./ui-utils";

export const TABS_LIST_BASE = css.class({
  display: "inline-flex",
  alignItems: "center",
  gap: 1,
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$tone-100/60",
  padding: 1,
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800/60",
  },
});

export const TABS_TRIGGER_BASE = css.class({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  borderRadius: "md",
  paddingInline: 4,
  paddingBlock: 2,
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
  color: "$tone-600",
  outlineStyle: "none",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-200/70",
    color: "$tone-900",
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500",
  },
  _selected: {
    backgroundColor: "$white",
    color: "$tone-900",
    boxShadow: "sm",
  },
  _dark: {
    color: "$tone-400",
    _hover: {
      backgroundColor: "$tone-700/70",
      color: "$tone-100",
    },
    _selected: {
      backgroundColor: "$tone-900",
      color: "$tone-100",
    },
  },
});

/** Selected-state styles, for non-Ark tab-like links (e.g. routed tabs). */
export const TABS_TRIGGER_SELECTED = css.class({
  backgroundColor: "$white",
  color: "$tone-900",
  boxShadow: "sm",
  _dark: {
    backgroundColor: "$tone-900",
    color: "$tone-100",
  },
});

export const Tabs = {
  Root: (
    props: React.ComponentProps<typeof ArkTabs.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTabs.Root
        className={cx(className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTabs.Root>)}
      />
    );
  },
  List: (
    props: React.ComponentProps<typeof ArkTabs.List> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTabs.List
        className={cx(TABS_LIST_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTabs.List>)}
      />
    );
  },
  Trigger: (
    props: React.ComponentProps<typeof ArkTabs.Trigger> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTabs.Trigger
        className={cx(TABS_TRIGGER_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTabs.Trigger>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkTabs.Content> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTabs.Content
        className={cx(className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTabs.Content>)}
      />
    );
  },
  Indicator: (
    props: React.ComponentProps<typeof ArkTabs.Indicator> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTabs.Indicator
        className={cx(className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTabs.Indicator>)}
      />
    );
  },
};
