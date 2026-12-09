import {
  Collapsible as ArkCollapsible,
  Combobox as ArkCombobox,
  Dialog as ArkDialog,
  FileUpload as ArkFileUpload,
  Menu as ArkMenu,
  Popover as ArkPopover,
  Slider as ArkSlider,
  TagsInput as ArkTagsInput,
  useCollapsibleContext,
  useFileUploadContext,
  type ListCollection,
} from "@ark-ui/react";
import * as React from "react";
import { LuCheck, LuChevronDown, LuX } from "react-icons/lu";
import { css } from "src/styles/css";

import { cx, useChakraProps, type ChakraStyleProps } from "./ui-utils";

const fullWidthClass = css.class({
  width: "full",
});

const z50Class = css.class({
  zIndex: "50",
});

const DIALOG_CONTENT_BASE = css.class({
  position: "relative",
  zIndex: "50",
  width: "full",
  maxWidth: "md",
  overscrollBehavior: "contain",
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  padding: 6,
  boxShadow: "xl",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-900",
    color: "$tone-100",
  },
});

const dialogBackdropClass = css.class({
  position: "fixed",
  inset: 0,
  zIndex: "50",
  backgroundColor: "$black/50",
});

const dialogPositionerClass = css.class({
  position: "fixed",
  inset: 0,
  zIndex: "50",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 4,
});

const dialogHeaderClass = css.class({
  marginBottom: 4,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 4,
});

const dialogTitleClass = css.class({
  fontSize: "lg",
  lineHeight: "1.75rem",
  fontWeight: "semibold",
});

const dialogDescriptionClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
  color: "$tone-600",
  _dark: { color: "$tone-300" },
});

const bodyTextClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
  color: "$tone-700",
  _dark: { color: "$tone-300" },
});

const dialogFooterClass = css.class({
  marginTop: 4,
  display: "flex",
  justifyContent: "flex-end",
  gap: 2,
});

const dialogCloseTriggerClass = css.class({
  position: "absolute",
  top: 4,
  right: 4,
  borderRadius: "sm",
  padding: 1,
  color: "$tone-500",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$tone-700",
  },
  _dark: {
    _hover: { backgroundColor: "$tone-800" },
  },
});

const menuContentClass = css.class({
  minWidth: "11rem",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  padding: 1,
  boxShadow: "lg",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800",
  },
});

const menuItemClass = css.class({
  display: "flex",
  cursor: "pointer",
  alignItems: "center",
  gap: 2,
  borderRadius: "sm",
  paddingInline: 2,
  paddingBlock: 1.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
  outlineStyle: "none",
  transition: "colors",
  _hover: { backgroundColor: "$tone-100" },
  _highlighted: { backgroundColor: "$tone-100" },
  _dark: {
    _hover: { backgroundColor: "$tone-700" },
    _highlighted: { backgroundColor: "$tone-700" },
  },
});

const menuSeparatorClass = css.class({
  backgroundColor: "$tone-200",
  marginBlock: 1,
  height: "px",
  _dark: { backgroundColor: "$tone-700" },
});

const popoverContentClass = css.class({
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  padding: 3,
  boxShadow: "lg",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800",
  },
});

const popoverArrowClass = css.class({
  color: "$tone-200",
  _dark: { color: "$tone-700" },
});

const collapsibleTriggerClass = css.class({
  cursor: "pointer",
  textAlign: "left",
});

const collapsibleContentClass = css.class({
  marginTop: 2,
});

const LIST_BASE = css.class({
  display: "flex",
  width: "full",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  paddingInlineStart: 3,
  paddingInlineEnd: 10,
  paddingBlock: 1.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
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

const comboboxLabelClass = css.class({
  marginBottom: 1,
  display: "block",
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
  color: "$tone-800",
  _dark: { color: "$tone-200" },
});

const comboboxControlClass = css.class({
  position: "relative",
});

const comboboxIndicatorGroupClass = css.class({
  position: "absolute",
  top: "50%",
  right: 2,
  display: "flex",
  transform: "translateY(-50%)",
  alignItems: "center",
});

const comboboxTriggerClass = css.class({
  display: "flex",
  alignItems: "center",
  color: "$tone-500",
  _dark: { color: "$tone-400" },
});

const comboboxContentClass = css.class({
  marginTop: 1,
  maxHeight: 60,
  width: "var(--reference-width)",
  overflow: "auto",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  padding: 1,
  boxShadow: "lg",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800",
  },
});

const comboboxItemGroupClass = css.class({
  paddingBlock: 0.5,
});

const comboboxItemGroupLabelClass = css.class({
  paddingInline: 2,
  paddingBlock: 1,
  fontSize: "xs",
  lineHeight: "1rem",
  fontWeight: "medium",
  color: "$tone-500",
  _dark: { color: "$tone-400" },
});

const comboboxItemClass = css.class({
  display: "flex",
  cursor: "pointer",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
  borderRadius: "sm",
  paddingInline: 2,
  paddingBlock: 1.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
  outlineStyle: "none",
  _hover: { backgroundColor: "$tone-100" },
  _highlighted: { backgroundColor: "$tone-100" },
  _dark: {
    _hover: { backgroundColor: "$tone-700" },
    _highlighted: { backgroundColor: "$tone-700" },
  },
});

const comboboxItemTextClass = css.class({
  minWidth: 0,
  flex: "1 1 0%",
});

const comboboxItemIndicatorClass = css.class({
  color: "$accent-600",
  _dark: { color: "$accent-400" },
});

const comboboxEmptyClass = css.class({
  paddingInline: 2,
  paddingBlock: 1.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
  color: "$tone-500",
  _dark: { color: "$tone-400" },
});

const TAGS_CONTROL_BASE = css.class({
  display: "flex",
  width: "full",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 1.5,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  padding: 1.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
  boxShadow: "sm",
  transition: "colors",
  _focusWithin: {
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

const tagsItemClass = css.class({
  display: "inline-flex",
  alignItems: "center",
});

const tagsItemPreviewClass = css.class({
  display: "flex",
  alignItems: "center",
  gap: 1,
  borderRadius: "sm",
  backgroundColor: "$tone-100",
  paddingInline: 2,
  paddingBlock: 0.5,
  fontSize: "sm",
  lineHeight: "1.25rem",
  _dark: { backgroundColor: "$tone-700" },
});

const tagsItemTextClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
});

const tagsItemDeleteTriggerClass = css.class({
  cursor: "pointer",
  borderRadius: "sm",
  padding: 0.5,
  color: "$tone-500",
  transition: "colors",
  _hover: { color: "$danger-600" },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$danger-500/40",
  },
  _dark: {
    color: "$tone-400",
    _hover: { color: "$danger-400" },
  },
});

const tagsItemInputClass = css.class({
  width: "full",
  borderRadius: "sm",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  paddingInline: 1,
  fontSize: "sm",
  lineHeight: "1.25rem",
  outlineStyle: "none",
  _dark: {
    borderColor: "$tone-600",
    backgroundColor: "$tone-800",
  },
});

const tagsInputClass = css.class({
  minWidth: "6rem",
  flex: "1 1 0%",
  backgroundColor: "transparent",
  paddingInline: 1,
  paddingBlock: 1,
  fontSize: "sm",
  lineHeight: "1.25rem",
  outlineStyle: "none",
  _placeholder: { color: "$tone-400" },
});

const tagsClearTriggerClass = css.class({
  cursor: "pointer",
  borderRadius: "sm",
  padding: 1,
  color: "$tone-500",
  transition: "colors",
  _hover: { color: "$danger-600" },
  _dark: {
    color: "$tone-400",
    _hover: { color: "$danger-400" },
  },
});

const sliderRootClass = css.class({
  width: "full",
  touchAction: "none",
  userSelect: "none",
});

const sliderLabelClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
});

const sliderValueTextClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
  color: "$tone-600",
  _dark: { color: "$tone-400" },
});

const sliderControlClass = css.class({
  position: "relative",
  display: "flex",
  height: 6,
  alignItems: "center",
});

const sliderTrackClass = css.class({
  position: "relative",
  height: 1.5,
  width: "full",
  overflow: "hidden",
  borderRadius: "full",
  backgroundColor: "$tone-200",
  _dark: { backgroundColor: "$tone-700" },
});

const sliderRangeClass = css.class({
  position: "absolute",
  height: "full",
  borderRadius: "full",
  backgroundColor: "$accent-600",
});

const sliderThumbClass = css.class({
  display: "block",
  height: 4,
  width: 4,
  borderRadius: "full",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-300",
  backgroundColor: "$white",
  boxShadow: "sm",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/60",
    outlineOffset: "2px",
  },
  _dark: {
    borderColor: "$tone-600",
    backgroundColor: "$tone-800",
  },
});

const fileUploadRootClass = css.class({
  display: "flex",
  width: "full",
  flexDirection: "column",
});

const fileUploadDropzoneClass = css.class({
  display: "flex",
  cursor: "pointer",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  borderRadius: "lg",
  borderWidth: "2px",
  borderStyle: "dashed",
  borderColor: "$tone-300",
  backgroundColor: "$tone-50",
  padding: 6,
  textAlign: "center",
  transition: "colors",
  _hover: {
    borderColor: "$tone-400",
    backgroundColor: "$tone-100",
  },
  _dark: {
    borderColor: "$tone-600",
    backgroundColor: "$tone-800",
    _hover: {
      borderColor: "$tone-500",
      backgroundColor: "$tone-700",
    },
  },
});

const fileUploadDropzoneContentClass = css.class({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 1,
});

const fileUploadListClass = css.class({
  marginTop: 2,
  width: "full",
});

const fileUploadItemGroupClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const fileUploadItemClass = css.class({
  display: "flex",
  width: "full",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  paddingInline: 3,
  paddingBlock: 2,
  fontSize: "sm",
  lineHeight: "1.25rem",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800",
  },
});

const fileUploadItemMetaClass = css.class({
  display: "flex",
  minWidth: 0,
  alignItems: "center",
  gap: 2,
});

const fileUploadItemNameClass = css.class({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontWeight: "medium",
});

const fileUploadItemSizeClass = css.class({
  color: "$tone-600",
  flexShrink: 0,
  fontSize: "xs",
  lineHeight: "1rem",
  _dark: { color: "$tone-400" },
});

const fileUploadItemDeleteClass = css.class({
  color: "$tone-500",
  borderRadius: "sm",
  padding: 1,
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$danger-600",
  },
  _dark: {
    color: "$tone-400",
    _hover: {
      backgroundColor: "$tone-700",
      color: "$danger-400",
    },
  },
});

const fileUploadClearTriggerClass = css.class({
  color: "$accent-600",
  marginTop: 2,
  fontSize: "sm",
  lineHeight: "1.25rem",
  _hover: { textDecoration: "underline" },
  _dark: { color: "$accent-400" },
});

export const Dialog = {
  Root: (props: React.ComponentProps<typeof ArkDialog.Root>) => (
    <ArkDialog.Root {...props} />
  ),
  Trigger: (props: React.ComponentProps<typeof ArkDialog.Trigger>) => (
    <ArkDialog.Trigger {...props} />
  ),
  Backdrop: (
    props: React.ComponentProps<typeof ArkDialog.Backdrop> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips the Chakra style props into classNames and
    // style; the remaining rest props spread onto the typed Ark component.
    return (
      <ArkDialog.Backdrop
        className={cx(dialogBackdropClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.Backdrop>)}
      />
    );
  },
  Positioner: (
    props: React.ComponentProps<typeof ArkDialog.Positioner> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkDialog.Positioner
        className={cx(dialogPositionerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.Positioner>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkDialog.Content> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkDialog.Content
        className={cx(DIALOG_CONTENT_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.Content>)}
      />
    );
  },
  Header: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <div
        className={cx(dialogHeaderClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  Title: (
    props: React.ComponentProps<typeof ArkDialog.Title> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkDialog.Title
        className={cx(dialogTitleClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.Title>)}
      />
    );
  },
  Description: (
    props: React.ComponentProps<typeof ArkDialog.Description> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkDialog.Description
        className={cx(dialogDescriptionClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.Description>)}
      />
    );
  },
  Body: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <div
        className={cx(bodyTextClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  Footer: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <div
        className={cx(dialogFooterClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  CloseTrigger: (
    props: React.ComponentProps<typeof ArkDialog.CloseTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkDialog.CloseTrigger
        aria-label="Close dialog"
        className={cx(dialogCloseTriggerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkDialog.CloseTrigger>)}
      >
        {props.children ?? <LuX />}
      </ArkDialog.CloseTrigger>
    );
  },
  ActionTrigger: (
    props: React.ComponentProps<typeof ArkDialog.CloseTrigger>,
  ) => <ArkDialog.CloseTrigger {...props} />,
};

export const Menu = {
  Root: (props: React.ComponentProps<typeof ArkMenu.Root>) => (
    <ArkMenu.Root {...props} />
  ),
  Trigger: (props: React.ComponentProps<typeof ArkMenu.Trigger>) => (
    <ArkMenu.Trigger {...props} />
  ),
  Positioner: (
    props: React.ComponentProps<typeof ArkMenu.Positioner> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkMenu.Positioner
        className={cx(z50Class, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkMenu.Positioner>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkMenu.Content> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkMenu.Content
        className={cx(menuContentClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkMenu.Content>)}
      />
    );
  },
  Item: (
    props: React.ComponentProps<typeof ArkMenu.Item> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkMenu.Item
        className={cx(menuItemClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkMenu.Item>)}
      />
    );
  },
  Separator: (props: React.ComponentProps<typeof ArkMenu.Separator>) => (
    <ArkMenu.Separator className={menuSeparatorClass} {...props} />
  ),
};

export const Popover = {
  Root: (props: React.ComponentProps<typeof ArkPopover.Root>) => (
    <ArkPopover.Root {...props} />
  ),
  Trigger: (props: React.ComponentProps<typeof ArkPopover.Trigger>) => (
    <ArkPopover.Trigger {...props} />
  ),
  Positioner: (
    props: React.ComponentProps<typeof ArkPopover.Positioner> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkPopover.Positioner
        className={cx(z50Class, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkPopover.Positioner>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkPopover.Content> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkPopover.Content
        className={cx(popoverContentClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkPopover.Content>)}
      />
    );
  },
  Arrow: (props: React.ComponentProps<typeof ArkPopover.Arrow>) => (
    <ArkPopover.Arrow className={popoverArrowClass} {...props} />
  ),
  ArrowTip: ArkPopover.ArrowTip,
  Body: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <div
        className={cx(bodyTextClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
};

export const Collapsible = {
  Root: (props: React.ComponentProps<typeof ArkCollapsible.Root>) => (
    <ArkCollapsible.Root {...props} />
  ),
  Trigger: (
    props: React.ComponentProps<typeof ArkCollapsible.Trigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCollapsible.Trigger
        className={cx(collapsibleTriggerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCollapsible.Trigger>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkCollapsible.Content> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCollapsible.Content
        className={cx(collapsibleContentClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCollapsible.Content>)}
      />
    );
  },
};

export { useCollapsibleContext };

export const Combobox = {
  Root: (
    props: Omit<React.ComponentProps<typeof ArkCombobox.Root>, "collection"> & {
      // oxlint-disable-next-line typescript/no-explicit-any -- compat layer accepts any collection type
      collection: ListCollection<any>;
    } & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Root
        className={cx(fullWidthClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Root>)}
      />
    );
  },
  RootProvider: (
    props: Omit<
      React.ComponentProps<typeof ArkCombobox.RootProvider>,
      "value"
    > & {
      // oxlint-disable-next-line typescript/no-explicit-any -- compat layer accepts any machine value
      value: any;
    } & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.RootProvider
        className={cx(fullWidthClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.RootProvider>)}
      />
    );
  },
  Label: (
    props: React.ComponentProps<typeof ArkCombobox.Label> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Label
        className={cx(comboboxLabelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Label>)}
      />
    );
  },
  Control: (
    props: React.ComponentProps<typeof ArkCombobox.Control> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Control
        className={cx(comboboxControlClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Control>)}
      />
    );
  },
  Input: (
    props: React.ComponentProps<typeof ArkCombobox.Input> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // When the input is composed into another control via `asChild` (e.g. the
    // tags input), the parent control owns the box chrome. Re-applying the
    // standalone combobox styles here creates a nested bordered/shadowed
    // container around the inner element.
    const isComposed = props["asChild"] === true;
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Input
        className={cx(isComposed ? undefined : LIST_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Input>)}
      />
    );
  },
  IndicatorGroup: (props: React.HTMLAttributes<HTMLSpanElement>) => (
    <span className={comboboxIndicatorGroupClass} {...props} />
  ),
  ClearTrigger: (
    props: React.ComponentProps<typeof ArkCombobox.ClearTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.ClearTrigger
        aria-label="Clear"
        className={cx(comboboxTriggerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.ClearTrigger>)}
      >
        <LuX />
      </ArkCombobox.ClearTrigger>
    );
  },
  Trigger: (props: React.ComponentProps<typeof ArkCombobox.Trigger>) => (
    <ArkCombobox.Trigger
      aria-label="Open options"
      className={comboboxTriggerClass}
      {...props}
    >
      <LuChevronDown />
    </ArkCombobox.Trigger>
  ),
  Positioner: (
    props: React.ComponentProps<typeof ArkCombobox.Positioner> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Positioner
        className={cx(z50Class, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Positioner>)}
      />
    );
  },
  Content: (
    props: React.ComponentProps<typeof ArkCombobox.Content> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Content
        className={cx(comboboxContentClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Content>)}
      />
    );
  },
  ItemGroup: (props: React.ComponentProps<typeof ArkCombobox.ItemGroup>) => (
    <ArkCombobox.ItemGroup className={comboboxItemGroupClass} {...props} />
  ),
  ItemGroupLabel: (
    props: React.ComponentProps<typeof ArkCombobox.ItemGroupLabel> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.ItemGroupLabel
        className={cx(comboboxItemGroupLabelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.ItemGroupLabel>)}
      />
    );
  },
  Item: (
    props: React.ComponentProps<typeof ArkCombobox.Item> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Item
        className={cx(comboboxItemClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Item>)}
      />
    );
  },
  ItemText: (
    props: React.ComponentProps<typeof ArkCombobox.ItemText> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.ItemText
        className={cx(comboboxItemTextClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.ItemText>)}
      />
    );
  },
  ItemIndicator: (
    props: React.ComponentProps<typeof ArkCombobox.ItemIndicator>,
  ) => (
    <ArkCombobox.ItemIndicator
      className={comboboxItemIndicatorClass}
      {...props}
    >
      <LuCheck />
    </ArkCombobox.ItemIndicator>
  ),
  Empty: (
    props: React.ComponentProps<typeof ArkCombobox.Empty> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkCombobox.Empty
        className={cx(comboboxEmptyClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkCombobox.Empty>)}
      />
    );
  },
};

export const TagsInput = {
  RootProvider: (
    props: Omit<
      React.ComponentProps<typeof ArkTagsInput.RootProvider>,
      "value"
    > & {
      // oxlint-disable-next-line typescript/no-explicit-any -- compat layer accepts any machine value
      value: any;
    } & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.RootProvider
        className={cx(fullWidthClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.RootProvider>)}
      />
    );
  },
  Control: (
    props: React.ComponentProps<typeof ArkTagsInput.Control> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.Control
        className={cx(TAGS_CONTROL_BASE, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.Control>)}
      />
    );
  },
  Item: (
    props: React.ComponentProps<typeof ArkTagsInput.Item> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.Item
        className={cx(tagsItemClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.Item>)}
      />
    );
  },
  ItemPreview: (
    props: React.ComponentProps<typeof ArkTagsInput.ItemPreview> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.ItemPreview
        className={cx(tagsItemPreviewClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.ItemPreview>)}
      />
    );
  },
  ItemText: (
    props: React.ComponentProps<typeof ArkTagsInput.ItemText> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.ItemText
        className={cx(tagsItemTextClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.ItemText>)}
      />
    );
  },
  ItemDeleteTrigger: (
    props: React.ComponentProps<typeof ArkTagsInput.ItemDeleteTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.ItemDeleteTrigger
        aria-label="Remove tag"
        className={cx(tagsItemDeleteTriggerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<
          typeof ArkTagsInput.ItemDeleteTrigger
        >)}
      >
        <LuX />
      </ArkTagsInput.ItemDeleteTrigger>
    );
  },
  ItemInput: (
    props: React.ComponentProps<typeof ArkTagsInput.ItemInput> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.ItemInput
        className={cx(tagsItemInputClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.ItemInput>)}
      />
    );
  },
  Input: (
    props: React.ComponentProps<typeof ArkTagsInput.Input> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.Input
        className={cx(tagsInputClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.Input>)}
      />
    );
  },
  ClearTrigger: (
    props: React.ComponentProps<typeof ArkTagsInput.ClearTrigger> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkTagsInput.ClearTrigger
        aria-label="Clear all tags"
        className={cx(tagsClearTriggerClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkTagsInput.ClearTrigger>)}
      >
        <LuX />
      </ArkTagsInput.ClearTrigger>
    );
  },
};

export const Slider = {
  Root: (
    props: React.ComponentProps<typeof ArkSlider.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Root
        className={cx(sliderRootClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Root>)}
      />
    );
  },
  Label: (
    props: React.ComponentProps<typeof ArkSlider.Label> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Label
        className={cx(sliderLabelClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Label>)}
      />
    );
  },
  ValueText: (
    props: React.ComponentProps<typeof ArkSlider.ValueText> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.ValueText
        className={cx(sliderValueTextClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.ValueText>)}
      />
    );
  },
  Control: (
    props: React.ComponentProps<typeof ArkSlider.Control> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Control
        className={cx(sliderControlClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Control>)}
      />
    );
  },
  Track: (
    props: React.ComponentProps<typeof ArkSlider.Track> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Track
        className={cx(sliderTrackClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Track>)}
      />
    );
  },
  Range: (
    props: React.ComponentProps<typeof ArkSlider.Range> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Range
        className={cx(sliderRangeClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Range>)}
      />
    );
  },
  Thumb: (
    props: React.ComponentProps<typeof ArkSlider.Thumb> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkSlider.Thumb
        className={cx(sliderThumbClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkSlider.Thumb>)}
      />
    );
  },
  HiddenInput: ArkSlider.HiddenInput,
};

export const FileUpload = {
  Root: (
    props: React.ComponentProps<typeof ArkFileUpload.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkFileUpload.Root
        className={cx(fileUploadRootClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkFileUpload.Root>)}
      />
    );
  },
  HiddenInput: ArkFileUpload.HiddenInput,
  Label: (props: React.ComponentProps<typeof ArkFileUpload.Label>) => (
    <ArkFileUpload.Label {...props} />
  ),
  Trigger: (props: React.ComponentProps<typeof ArkFileUpload.Trigger>) => (
    <ArkFileUpload.Trigger {...props} />
  ),
  Dropzone: (
    props: React.ComponentProps<typeof ArkFileUpload.Dropzone> &
      ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <ArkFileUpload.Dropzone
        className={cx(fileUploadDropzoneClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkFileUpload.Dropzone>)}
      />
    );
  },
  DropzoneContent: (
    props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component at the call site.
    return (
      <div
        className={cx(fileUploadDropzoneContentClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  List: ({
    clearable,
    showSize,
    className,
    ...props
  }: {
    clearable?: boolean;
    showSize?: boolean;
  } & React.HTMLAttributes<HTMLDivElement>) => {
    const api = useFileUploadContext();
    const files = api.acceptedFiles;
    if (files.length === 0) return null;
    return (
      <div className={cx(fileUploadListClass, className)} {...props}>
        <ArkFileUpload.ItemGroup className={fileUploadItemGroupClass}>
          {files.map((file) => (
            <ArkFileUpload.Item
              className={fileUploadItemClass}
              file={file}
              key={file.name}
            >
              <span className={fileUploadItemMetaClass}>
                <ArkFileUpload.ItemName className={fileUploadItemNameClass} />
                {showSize && (
                  <ArkFileUpload.ItemSizeText
                    className={fileUploadItemSizeClass}
                  />
                )}
              </span>
              <ArkFileUpload.ItemDeleteTrigger
                aria-label={`Remove ${file.name}`}
                className={fileUploadItemDeleteClass}
              >
                <LuX />
              </ArkFileUpload.ItemDeleteTrigger>
            </ArkFileUpload.Item>
          ))}
        </ArkFileUpload.ItemGroup>
        {clearable && (
          <ArkFileUpload.ClearTrigger className={fileUploadClearTriggerClass}>
            Clear all
          </ArkFileUpload.ClearTrigger>
        )}
      </div>
    );
  },
};
