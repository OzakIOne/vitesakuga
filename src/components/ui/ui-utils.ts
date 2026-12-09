import { cloneElement, isValidElement } from "react";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";

export { cx };

/** Look up a class token in a `satisfies`-validated size map by caller key. */
export function classToken(
  map: Record<string, string>,
  key: string,
  fallback: string,
): string {
  return map[key] ?? map[fallback] ?? "";
}

function lookupClass(
  map: Record<string, string>,
  key: string,
): string | undefined {
  return map[key];
}

export function Slot({
  children,
  ...props
}: {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>): React.ReactNode {
  if (!isValidElement(children)) {
    return null;
  }
  // SAFETY: isValidElement(children) proves children is a React element; only
  // `className` is read from its otherwise untyped props bag.
  const element = children as React.ReactElement<
    React.HTMLAttributes<HTMLElement>
  >;
  return cloneElement(element, {
    ...props,
    className: cx(element.props.className, props.className),
  });
}

type StyleValue = string | number | boolean | undefined | null;
type StyleObject = Record<string, StyleValue>;
type ChakraValue = StyleValue | StyleObject;

function isString(value: ChakraValue): value is string {
  return typeof value === "string";
}

function isStyleObject(value: ChakraValue): value is StyleObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const TEXT_COLOR_CLASSES = {
  fg: css.class({
    color: "$neutral-tone-900",
    _dark: { color: "$neutral-tone-100" },
  }),
  "fg.subtle": css.class({
    color: "$neutral-tone-500",
    _dark: { color: "$neutral-tone-400" },
  }),
  "fg.muted": css.class({
    color: "$neutral-tone-600",
    _dark: { color: "$neutral-tone-400" },
  }),
  white: css.class({ color: "$white" }),
  "gray.300": css.class({ color: "$tone-300" }),
  "gray.400": css.class({
    color: "$tone-600",
    _dark: { color: "$tone-400" },
  }),
  "gray.500": css.class({
    color: "$tone-500",
    _dark: { color: "$tone-400" },
  }),
  "gray.600": css.class({
    color: "$tone-600",
    _dark: { color: "$tone-400" },
  }),
  "gray.700": css.class({
    color: "$tone-700",
    _dark: { color: "$tone-300" },
  }),
  "gray.800": css.class({
    color: "$tone-800",
    _dark: { color: "$tone-200" },
  }),
  "blue.500": css.class({
    color: "$accent-600",
    _dark: { color: "$accent-400" },
  }),
  "blue.600": css.class({
    color: "$accent-600",
    _dark: { color: "$accent-400" },
  }),
  "blue.700": css.class({
    color: "$accent-700",
    _dark: { color: "$accent-300" },
  }),
  "green.600": css.class({
    color: "$success-600",
    _dark: { color: "$success-400" },
  }),
  "green.700": css.class({
    color: "$success-700",
    _dark: { color: "$success-300" },
  }),
  "orange.600": css.class({
    color: "$warning-600",
    _dark: { color: "$warning-400" },
  }),
  "orange.700": css.class({
    color: "$warning-700",
    _dark: { color: "$warning-300" },
  }),
  "red.500": css.class({
    color: "$danger-500",
    _dark: { color: "$danger-400" },
  }),
  "red.600": css.class({
    color: "$danger-600",
    _dark: { color: "$danger-400" },
  }),
  "red.700": css.class({
    color: "$danger-700",
    _dark: { color: "$danger-300" },
  }),
} satisfies Record<string, string>;

const BG_COLOR_CLASSES = {
  white: css.class({ backgroundColor: "$white" }),
  black: css.class({ backgroundColor: "$black" }),
  transparent: css.class({ backgroundColor: "transparent" }),
  "gray.50": css.class({
    backgroundColor: "$tone-50",
    _dark: { backgroundColor: "$tone-800" },
  }),
  "gray.100": css.class({
    backgroundColor: "$tone-100",
    _dark: { backgroundColor: "$tone-800" },
  }),
  "gray.800": css.class({ backgroundColor: "$tone-800" }),
  "gray.900": css.class({ backgroundColor: "$tone-900" }),
  "blue.50": css.class({
    backgroundColor: "$accent-50",
    _dark: { backgroundColor: "$accent-950/30" },
  }),
  "red.50": css.class({
    backgroundColor: "$danger-50",
    _dark: { backgroundColor: "$danger-950/30" },
  }),
  "red.500": css.class({ backgroundColor: "$danger-500" }),
  "green.50": css.class({
    backgroundColor: "$success-50",
    _dark: { backgroundColor: "$success-950/40" },
  }),
  "orange.50": css.class({
    backgroundColor: "$warning-50",
    _dark: { backgroundColor: "$warning-950/40" },
  }),
} satisfies Record<string, string>;

const BORDER_COLOR_CLASSES = {
  border: css.class({
    borderColor: "$neutral-tone-200",
    _dark: { borderColor: "$neutral-tone-700" },
  }),
  fg: css.class({
    borderColor: "$neutral-tone-900",
    _dark: { borderColor: "$neutral-tone-100" },
  }),
  transparent: css.class({ borderColor: "transparent" }),
  "gray.100": css.class({
    borderColor: "$tone-100",
    _dark: { borderColor: "$tone-800" },
  }),
  "gray.200": css.class({
    borderColor: "$tone-200",
    _dark: { borderColor: "$tone-700" },
  }),
  "gray.300": css.class({
    borderColor: "$tone-300",
    _dark: { borderColor: "$tone-600" },
  }),
  "blue.500": css.class({
    borderColor: "$accent-500",
    _dark: { borderColor: "$accent-400" },
  }),
  "green.200": css.class({
    borderColor: "$success-200",
    _dark: { borderColor: "$success-900" },
  }),
  "orange.300": css.class({
    borderColor: "$warning-300",
    _dark: { borderColor: "$warning-700" },
  }),
} satisfies Record<string, string>;

const DEFAULT_BORDER_COLOR_CLASS = css.class({
  borderColor: "$tone-200",
  _dark: { borderColor: "$tone-700" },
});

const BORDER_WIDTH_CLASSES = {
  all1: css.class({ borderWidth: "1px", borderStyle: "solid" }),
  all4: css.class({ borderWidth: "4px", borderStyle: "solid" }),
  all0: css.class({ borderWidth: 0 }),
  top1: css.class({ borderTopWidth: "1px", borderTopStyle: "solid" }),
  top0: css.class({ borderTopWidth: 0 }),
  bottom1: css.class({ borderBottomWidth: "1px", borderBottomStyle: "solid" }),
  bottom0: css.class({ borderBottomWidth: 0 }),
  left1: css.class({ borderLeftWidth: "1px", borderLeftStyle: "solid" }),
  left0: css.class({ borderLeftWidth: 0 }),
  right1: css.class({ borderRightWidth: "1px", borderRightStyle: "solid" }),
  right0: css.class({ borderRightWidth: 0 }),
};

const DISPLAY_BASE_CLASSES = {
  flex: css.class({ display: "flex" }),
  "inline-flex": css.class({ display: "inline-flex" }),
  block: css.class({ display: "block" }),
  "inline-block": css.class({ display: "inline-block" }),
  inline: css.class({ display: "inline" }),
  grid: css.class({ display: "grid" }),
  none: css.class({ display: "none" }),
} satisfies Record<string, string>;

const DISPLAY_MD_CLASSES = {
  flex: css.class({ md: { display: "flex" } }),
  "inline-flex": css.class({ md: { display: "inline-flex" } }),
  block: css.class({ md: { display: "block" } }),
  "inline-block": css.class({ md: { display: "inline-block" } }),
  grid: css.class({ md: { display: "grid" } }),
  none: css.class({ md: { display: "none" } }),
} satisfies Record<string, string>;

const ALIGN_ITEMS_CLASSES = {
  start: css.class({ alignItems: "flex-start" }),
  "flex-start": css.class({ alignItems: "flex-start" }),
  center: css.class({ alignItems: "center" }),
  end: css.class({ alignItems: "flex-end" }),
  "flex-end": css.class({ alignItems: "flex-end" }),
  stretch: css.class({ alignItems: "stretch" }),
  baseline: css.class({ alignItems: "baseline" }),
} satisfies Record<string, string>;

const JUSTIFY_CONTENT_CLASSES = {
  start: css.class({ justifyContent: "flex-start" }),
  "flex-start": css.class({ justifyContent: "flex-start" }),
  center: css.class({ justifyContent: "center" }),
  end: css.class({ justifyContent: "flex-end" }),
  "flex-end": css.class({ justifyContent: "flex-end" }),
  between: css.class({ justifyContent: "space-between" }),
  "space-between": css.class({ justifyContent: "space-between" }),
  around: css.class({ justifyContent: "space-around" }),
  "space-around": css.class({ justifyContent: "space-around" }),
} satisfies Record<string, string>;

const ALIGN_SELF_CLASSES = {
  auto: css.class({ alignSelf: "auto" }),
  start: css.class({ alignSelf: "flex-start" }),
  "flex-start": css.class({ alignSelf: "flex-start" }),
  center: css.class({ alignSelf: "center" }),
  end: css.class({ alignSelf: "flex-end" }),
  "flex-end": css.class({ alignSelf: "flex-end" }),
  stretch: css.class({ alignSelf: "stretch" }),
} satisfies Record<string, string>;

const FLEX_DIRECTION_CLASSES = {
  row: css.class({ flexDirection: "row" }),
  column: css.class({ flexDirection: "column" }),
} satisfies Record<string, string>;

const FLEX_WRAP_CLASSES = {
  wrap: css.class({ flexWrap: "wrap" }),
  nowrap: css.class({ flexWrap: "nowrap" }),
} satisfies Record<string, string>;

const POSITION_CLASSES = {
  relative: css.class({ position: "relative" }),
  absolute: css.class({ position: "absolute" }),
  fixed: css.class({ position: "fixed" }),
  sticky: css.class({ position: "sticky" }),
  static: css.class({ position: "static" }),
} satisfies Record<string, string>;

const OVERFLOW_CLASSES = {
  hidden: css.class({ overflow: "hidden" }),
  auto: css.class({ overflow: "auto" }),
  visible: css.class({ overflow: "visible" }),
  scroll: css.class({ overflow: "scroll" }),
} satisfies Record<string, string>;

const OVERFLOW_X_CLASSES = {
  hidden: css.class({ overflowX: "hidden" }),
  auto: css.class({ overflowX: "auto" }),
} satisfies Record<string, string>;

const OVERFLOW_Y_CLASSES = {
  hidden: css.class({ overflowY: "hidden" }),
  auto: css.class({ overflowY: "auto" }),
} satisfies Record<string, string>;

const CURSOR_CLASSES = {
  pointer: css.class({ cursor: "pointer" }),
  default: css.class({ cursor: "default" }),
  "not-allowed": css.class({ cursor: "not-allowed" }),
} satisfies Record<string, string>;

const OBJECT_FIT_CLASSES = {
  contain: css.class({ objectFit: "contain" }),
  cover: css.class({ objectFit: "cover" }),
  fill: css.class({ objectFit: "fill" }),
} satisfies Record<string, string>;

const ASPECT_RATIO_CLASSES = {
  square: css.class({ aspectRatio: "1 / 1" }),
  "16 / 9": css.class({ aspectRatio: "16 / 9" }),
  "4 / 3": css.class({ aspectRatio: "4 / 3" }),
} satisfies Record<string, string>;

const RADIUS_CLASSES = {
  none: css.class({ borderRadius: "none" }),
  sm: css.class({ borderRadius: "sm" }),
  md: css.class({ borderRadius: "md" }),
  lg: css.class({ borderRadius: "lg" }),
  xl: css.class({ borderRadius: "xl" }),
  full: css.class({ borderRadius: "full" }),
} satisfies Record<string, string>;

const SHADOW_CLASSES = {
  none: css.class({ boxShadow: "none" }),
  xs: css.class({ boxShadow: "xs" }),
  sm: css.class({ boxShadow: "sm" }),
  md: css.class({ boxShadow: "md" }),
  lg: css.class({ boxShadow: "lg" }),
  xl: css.class({ boxShadow: "xl" }),
} satisfies Record<string, string>;

const FONT_SIZE_CLASSES = {
  xs: css.class({ fontSize: "xs", lineHeight: "1rem" }),
  sm: css.class({ fontSize: "sm", lineHeight: "1.25rem" }),
  base: css.class({ fontSize: "base", lineHeight: "1.5rem" }),
  lg: css.class({ fontSize: "lg", lineHeight: "1.75rem" }),
  xl: css.class({ fontSize: "xl", lineHeight: "1.75rem" }),
  "2xl": css.class({ fontSize: "2xl", lineHeight: "2rem" }),
  "3xl": css.class({ fontSize: "3xl", lineHeight: "2.25rem" }),
  "4xl": css.class({ fontSize: "4xl", lineHeight: "2.5rem" }),
} satisfies Record<string, string>;

const FONT_WEIGHT_CLASSES = {
  normal: css.class({ fontWeight: "normal" }),
  medium: css.class({ fontWeight: "medium" }),
  semibold: css.class({ fontWeight: "semibold" }),
  bold: css.class({ fontWeight: "bold" }),
} satisfies Record<string, string>;

const FONT_STYLE_CLASSES = {
  italic: css.class({ fontStyle: "italic" }),
  normal: css.class({ fontStyle: "normal" }),
} satisfies Record<string, string>;

const TEXT_ALIGN_CLASSES = {
  left: css.class({ textAlign: "left" }),
  start: css.class({ textAlign: "left" }),
  center: css.class({ textAlign: "center" }),
  right: css.class({ textAlign: "right" }),
  end: css.class({ textAlign: "right" }),
} satisfies Record<string, string>;

const LINE_CLAMP_CLASSES = {
  "1": css.class({
    overflow: "hidden",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: "1",
  }),
  "2": css.class({
    overflow: "hidden",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: "2",
  }),
  "3": css.class({
    overflow: "hidden",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: "3",
  }),
} satisfies Record<string, string>;

const TRANSITION_PROPERTY_CLASSES = {
  all: css.class({
    transitionProperty: "all",
    transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
    transitionDuration: "150ms",
  }),
  colors: css.class({ transition: "colors" }),
  transform: css.class({ transition: "transform" }),
  opacity: css.class({ transition: "opacity" }),
  filter: css.class({
    transitionProperty: "filter",
    transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
    transitionDuration: "150ms",
  }),
} satisfies Record<string, string>;

const TRANSITION_DURATION_CLASSES = {
  "150ms": css.class({ transitionDuration: "150ms" }),
  "200ms": css.class({ transitionDuration: "200ms" }),
  "300ms": css.class({ transitionDuration: "300ms" }),
} satisfies Record<string, string>;

const MAX_W_CLASSES = {
  none: css.class({ maxWidth: "none" }),
  xs: css.class({ maxWidth: "xs" }),
  sm: css.class({ maxWidth: "sm" }),
  md: css.class({ maxWidth: "md" }),
  lg: css.class({ maxWidth: "lg" }),
  xl: css.class({ maxWidth: "xl" }),
  "2xl": css.class({ maxWidth: "2xl" }),
  "3xl": css.class({ maxWidth: "3xl" }),
  "4xl": css.class({ maxWidth: "4xl" }),
  "5xl": css.class({ maxWidth: "5xl" }),
  "6xl": css.class({ maxWidth: "6xl" }),
  "7xl": css.class({ maxWidth: "7xl" }),
  full: css.class({ maxWidth: "100%" }),
} satisfies Record<string, string>;

const FLEX_1_CLASS = css.class({ flex: "1 1 0%" });
const SHRINK_0_CLASS = css.class({ flexShrink: 0 });
const SHRINK_1_CLASS = css.class({ flexShrink: 1 });
const GROW_0_CLASS = css.class({ flexGrow: 0 });
const GROW_1_CLASS = css.class({ flexGrow: 1 });
const W_FULL_CLASS = css.class({ width: "100%" });
const W_AUTO_CLASS = css.class({ width: "auto" });
const W_FIT_CLASS = css.class({ width: "fit-content" });
const H_FULL_CLASS = css.class({ height: "100%" });
const H_AUTO_CLASS = css.class({ height: "auto" });
const MIN_W_0_CLASS = css.class({ minWidth: 0 });
const MX_AUTO_CLASS = css.class({ marginInline: "auto" });

const GROUP_HOVER_COLOR_CLASSES = {
  "gray.600": css.class({
    _groupHover: {
      color: "$tone-600",
      _dark: { color: "$tone-400" },
    },
  }),
} satisfies Record<string, string>;

const GROUP_HOVER_BRIGHTNESS_75_CLASS = css.class({
  _groupHover: { filter: "brightness(0.75)" },
});

const HOVER_COLOR_CLASSES = {
  "gray.600": css.class({
    _hover: {
      color: "$tone-600",
      _dark: { color: "$tone-400" },
    },
  }),
  "blue.600": css.class({
    _hover: {
      color: "$accent-600",
      _dark: { color: "$accent-400" },
    },
  }),
} satisfies Record<string, string>;

const NUMERIC_SPACE_PATTERN = /^-?\d+(?:\.\d+)?$/;

function toCssSpace(value: StyleValue): string | undefined {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    value === false
  ) {
    return undefined;
  }
  const str = String(value).trim();
  if (str === "auto" || str === "none") return str;
  if (str === "full") return "100%";
  if (str === "fit") return "fit-content";
  if (str === "px") return "1px";
  if (NUMERIC_SPACE_PATTERN.test(str)) {
    const n = Number(str);
    return n === 0 ? "0" : `${n * 0.25}rem`;
  }
  return str;
}

const GAP_CLASSES = {
  "0": css.class({ gap: 0 }),
  "0.5": css.class({ gap: 0.5 }),
  "1": css.class({ gap: 1 }),
  "1.5": css.class({ gap: 1.5 }),
  "2": css.class({ gap: 2 }),
  "3": css.class({ gap: 3 }),
  "4": css.class({ gap: 4 }),
  "5": css.class({ gap: 5 }),
  "6": css.class({ gap: 6 }),
  "8": css.class({ gap: 8 }),
} satisfies Record<string, string>;

const PADDING_CLASSES = {
  "0": css.class({ padding: 0 }),
  "1": css.class({ padding: 1 }),
  "2": css.class({ padding: 2 }),
  "3": css.class({ padding: 3 }),
  "4": css.class({ padding: 4 }),
  "5": css.class({ padding: 5 }),
  "6": css.class({ padding: 6 }),
  "8": css.class({ padding: 8 }),
} satisfies Record<string, string>;

const PX_CLASSES = {
  "1": css.class({ paddingInline: 1 }),
  "1.5": css.class({ paddingInline: 1.5 }),
  "2": css.class({ paddingInline: 2 }),
  "2.5": css.class({ paddingInline: 2.5 }),
  "3": css.class({ paddingInline: 3 }),
  "4": css.class({ paddingInline: 4 }),
  "6": css.class({ paddingInline: 6 }),
} satisfies Record<string, string>;

const PY_CLASSES = {
  "0.5": css.class({ paddingBlock: 0.5 }),
  "1": css.class({ paddingBlock: 1 }),
  "1.5": css.class({ paddingBlock: 1.5 }),
  "2": css.class({ paddingBlock: 2 }),
  "4": css.class({ paddingBlock: 4 }),
  "6": css.class({ paddingBlock: 6 }),
  "8": css.class({ paddingBlock: 8 }),
} satisfies Record<string, string>;

const PT_CLASSES = {
  "2": css.class({ paddingTop: 2 }),
  "3": css.class({ paddingTop: 3 }),
  "4": css.class({ paddingTop: 4 }),
  "16": css.class({ paddingTop: 16 }),
} satisfies Record<string, string>;

const PB_CLASSES = {
  "0": css.class({ paddingBottom: 0 }),
  "2": css.class({ paddingBottom: 2 }),
  "4": css.class({ paddingBottom: 4 }),
} satisfies Record<string, string>;

const MT_CLASSES = {
  "0.5": css.class({ marginTop: 0.5 }),
  "1": css.class({ marginTop: 1 }),
  "2": css.class({ marginTop: 2 }),
  "3": css.class({ marginTop: 3 }),
  "4": css.class({ marginTop: 4 }),
  "6": css.class({ marginTop: 6 }),
  "8": css.class({ marginTop: 8 }),
} satisfies Record<string, string>;

const MB_CLASSES = {
  "1": css.class({ marginBottom: 1 }),
  "2": css.class({ marginBottom: 2 }),
  "3": css.class({ marginBottom: 3 }),
  "4": css.class({ marginBottom: 4 }),
  "5": css.class({ marginBottom: 5 }),
  "6": css.class({ marginBottom: 6 }),
  "8": css.class({ marginBottom: 8 }),
} satisfies Record<string, string>;

const ML_CLASSES = {
  "1": css.class({ marginLeft: 1 }),
  "2": css.class({ marginLeft: 2 }),
} satisfies Record<string, string>;

const MR_CLASSES = {
  "1": css.class({ marginRight: 1 }),
  "2": css.class({ marginRight: 2 }),
} satisfies Record<string, string>;

function applySpaceOrStyle(
  value: ChakraValue,
  table: Record<string, string> | undefined,
  styleProp: keyof React.CSSProperties,
  classes: string[],
  setStyle: <K extends keyof React.CSSProperties>(
    prop: K,
    val: React.CSSProperties[K],
  ) => void,
) {
  if (isStyleObject(value)) {
    const base = value["base"];
    if (base !== undefined && base !== null) {
      applySpaceOrStyle(base, table, styleProp, classes, setStyle);
    }
    return;
  }
  const key = String(value);
  const hit = table?.[key];
  if (hit) {
    classes.push(hit);
    return;
  }
  const resolved = toCssSpace(value);
  if (resolved !== undefined) {
    setStyle(styleProp, resolved);
  }
}

/** Concrete value contract for the Chakra-style props this layer understands. */
type ChakraStyleKeys = {
  p?: ChakraValue;
  px?: ChakraValue;
  py?: ChakraValue;
  pt?: ChakraValue;
  pb?: ChakraValue;
  pl?: ChakraValue;
  pr?: ChakraValue;
  ps?: ChakraValue;
  pe?: ChakraValue;
  padding?: ChakraValue;
  m?: ChakraValue;
  mx?: ChakraValue;
  my?: ChakraValue;
  mt?: ChakraValue;
  mb?: ChakraValue;
  ml?: ChakraValue;
  mr?: ChakraValue;
  ms?: ChakraValue;
  me?: ChakraValue;
  w?: ChakraValue;
  width?: ChakraValue;
  maxW?: ChakraValue;
  minW?: ChakraValue;
  h?: ChakraValue;
  height?: ChakraValue;
  minH?: ChakraValue;
  minHeight?: ChakraValue;
  maxH?: ChakraValue;
  boxSize?: ChakraValue;
  display?: ChakraValue;
  alignItems?: ChakraValue;
  align?: ChakraValue;
  justifyContent?: ChakraValue;
  justify?: ChakraValue;
  flex?: ChakraValue;
  flexShrink?: ChakraValue;
  flexGrow?: ChakraValue;
  alignSelf?: ChakraValue;
  direction?: ChakraValue;
  flexWrap?: ChakraValue;
  wrap?: ChakraValue;
  gap?: ChakraValue;
  position?: ChakraValue;
  top?: ChakraValue;
  left?: ChakraValue;
  right?: ChakraValue;
  bottom?: ChakraValue;
  zIndex?: ChakraValue;
  aspectRatio?: ChakraValue;
  objectFit?: ChakraValue;
  overflow?: ChakraValue;
  overflowY?: ChakraValue;
  overflowX?: ChakraValue;
  cursor?: ChakraValue;
  transition?: ChakraValue;
  transitionProperty?: ChakraValue;
  transitionDuration?: ChakraValue;
  rounded?: ChakraValue;
  borderRadius?: ChakraValue;
  border?: ChakraValue;
  borderTop?: ChakraValue;
  borderBottom?: ChakraValue;
  borderLeft?: ChakraValue;
  borderRight?: ChakraValue;
  borderColor?: ChakraValue;
  bg?: ChakraValue;
  backgroundColor?: ChakraValue;
  shadow?: ChakraValue;
  color?: ChakraValue;
  fontSize?: ChakraValue;
  fontWeight?: ChakraValue;
  fontStyle?: ChakraValue;
  textAlign?: ChakraValue;
  textStyle?: ChakraValue;
  lineClamp?: ChakraValue;
  opacity?: ChakraValue;
  size?: ChakraValue;
  _hover?: StyleObject;
  _groupHover?: StyleObject;
  transform?: string;
};

export type ChakraStyleProps = {
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
} & ChakraStyleKeys;

/** Result of extracting Chakra-style props from a component's props bag. */
// oxlint-disable-next-line typescript/consistent-type-definitions -- an interface keeps `no-known-value-widening` from resolving this owner contract
export interface ChakraPropsResult {
  className: string;
  style: React.CSSProperties | undefined;
  // The rest props are re-spread onto polymorphic Ark/native elements whose
  // exact prop types vary per call site; keep them loose in this compat layer.
  // oxlint-disable-next-line typescript/no-explicit-any -- intentional compat shim
  rest: any;
}

/** Re-type the loose rest bag as HTML div attributes for spreading. */
export function asDivProps(
  rest: ChakraPropsResult["rest"],
): React.HTMLAttributes<HTMLDivElement> {
  // SAFETY: rest holds the leftover props after Chakra-style props are
  // extracted from a `BoxProps` bag (HTMLAttributes<HTMLDivElement> &
  // ChakraStyleProps), so every remaining key is a valid div attribute.
  return rest as React.HTMLAttributes<HTMLDivElement>;
}

export function useChakraProps<P extends ChakraStyleProps>(
  props: P,
): ChakraPropsResult {
  const classes: string[] = [];
  let callerClassName: string | undefined;
  const rest: ChakraPropsResult["rest"] = {};
  let computedStyle: React.CSSProperties | undefined;
  let hasBorderWidth = false;
  let hasBorderColor = false;

  const setStyle = <K extends keyof React.CSSProperties>(
    prop: K,
    val: React.CSSProperties[K],
  ) => {
    computedStyle ??= {};
    computedStyle[prop] = val;
  };

  for (const [key, rawValue] of Object.entries(props)) {
    // SAFETY: each style key's value is declared by the caller as a scalar or
    // responsive object; any non-conforming value is ignored by the switch.
    const value: ChakraValue | undefined = rawValue as ChakraValue | undefined;
    if (value === undefined) continue;

    switch (key) {
      case "className": {
        if (isString(value)) callerClassName = value;
        break;
      }
      case "style": {
        break;
      }
      case "p":
      case "padding": {
        applySpaceOrStyle(value, PADDING_CLASSES, "padding", classes, setStyle);
        break;
      }
      case "px": {
        applySpaceOrStyle(
          value,
          PX_CLASSES,
          "paddingInline",
          classes,
          setStyle,
        );
        break;
      }
      case "py": {
        applySpaceOrStyle(value, PY_CLASSES, "paddingBlock", classes, setStyle);
        break;
      }
      case "pt": {
        applySpaceOrStyle(value, PT_CLASSES, "paddingTop", classes, setStyle);
        break;
      }
      case "pb": {
        applySpaceOrStyle(
          value,
          PB_CLASSES,
          "paddingBottom",
          classes,
          setStyle,
        );
        break;
      }
      case "pl": {
        applySpaceOrStyle(value, undefined, "paddingLeft", classes, setStyle);
        break;
      }
      case "pr": {
        applySpaceOrStyle(value, undefined, "paddingRight", classes, setStyle);
        break;
      }
      case "ps": {
        applySpaceOrStyle(
          value,
          undefined,
          "paddingInlineStart",
          classes,
          setStyle,
        );
        break;
      }
      case "pe": {
        applySpaceOrStyle(
          value,
          undefined,
          "paddingInlineEnd",
          classes,
          setStyle,
        );
        break;
      }
      case "m": {
        applySpaceOrStyle(value, undefined, "margin", classes, setStyle);
        break;
      }
      case "mx": {
        if (value === "auto") {
          classes.push(MX_AUTO_CLASS);
        } else {
          applySpaceOrStyle(
            value,
            undefined,
            "marginInline",
            classes,
            setStyle,
          );
        }
        break;
      }
      case "my": {
        applySpaceOrStyle(value, undefined, "marginBlock", classes, setStyle);
        break;
      }
      case "mt": {
        applySpaceOrStyle(value, MT_CLASSES, "marginTop", classes, setStyle);
        break;
      }
      case "mb": {
        applySpaceOrStyle(value, MB_CLASSES, "marginBottom", classes, setStyle);
        break;
      }
      case "ml": {
        applySpaceOrStyle(value, ML_CLASSES, "marginLeft", classes, setStyle);
        break;
      }
      case "mr": {
        applySpaceOrStyle(value, MR_CLASSES, "marginRight", classes, setStyle);
        break;
      }
      case "ms": {
        applySpaceOrStyle(
          value,
          undefined,
          "marginInlineStart",
          classes,
          setStyle,
        );
        break;
      }
      case "me": {
        applySpaceOrStyle(
          value,
          undefined,
          "marginInlineEnd",
          classes,
          setStyle,
        );
        break;
      }
      case "w":
      case "width": {
        const str = String(value);
        if (str === "full" || str === "100%") classes.push(W_FULL_CLASS);
        else if (str === "auto") classes.push(W_AUTO_CLASS);
        else if (str === "fit") classes.push(W_FIT_CLASS);
        else {
          const resolved = toCssSpace(str);
          if (resolved !== undefined) setStyle("width", resolved);
        }
        break;
      }
      case "maxW": {
        const str = String(value);
        const hit = lookupClass(MAX_W_CLASSES, str);
        if (hit) classes.push(hit);
        else {
          const resolved = toCssSpace(str);
          if (resolved !== undefined) setStyle("maxWidth", resolved);
        }
        break;
      }
      case "minW": {
        const str = String(value);
        if (str === "0") classes.push(MIN_W_0_CLASS);
        else {
          const resolved = toCssSpace(str);
          if (resolved !== undefined) setStyle("minWidth", resolved);
        }
        break;
      }
      case "h":
      case "height": {
        const str = String(value);
        if (str === "full" || str === "100%") classes.push(H_FULL_CLASS);
        else if (str === "auto") classes.push(H_AUTO_CLASS);
        else {
          const resolved = toCssSpace(str);
          if (resolved !== undefined) setStyle("height", resolved);
        }
        break;
      }
      case "minH":
      case "minHeight": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("minHeight", resolved);
        break;
      }
      case "maxH": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("maxHeight", resolved);
        break;
      }
      case "boxSize": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) {
          setStyle("width", resolved);
          setStyle("height", resolved);
        }
        break;
      }
      case "display": {
        if (isStyleObject(value)) {
          const base = value["base"];
          if (base !== undefined && base !== null) {
            const hit = lookupClass(DISPLAY_BASE_CLASSES, String(base));
            if (hit) classes.push(hit);
          }
          const md = value["md"];
          if (md !== undefined && md !== null) {
            const hit = lookupClass(DISPLAY_MD_CLASSES, String(md));
            if (hit) classes.push(hit);
          }
        } else {
          const hit = lookupClass(DISPLAY_BASE_CLASSES, String(value));
          if (hit) classes.push(hit);
        }
        break;
      }
      case "alignItems":
      case "align": {
        const hit = lookupClass(ALIGN_ITEMS_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "justifyContent":
      case "justify": {
        const hit = lookupClass(JUSTIFY_CONTENT_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "flex": {
        if (value === "1" || value === 1) classes.push(FLEX_1_CLASS);
        else setStyle("flex", String(value));
        break;
      }
      case "flexShrink": {
        classes.push(Number(value) === 0 ? SHRINK_0_CLASS : SHRINK_1_CLASS);
        break;
      }
      case "flexGrow": {
        classes.push(Number(value) === 0 ? GROW_0_CLASS : GROW_1_CLASS);
        break;
      }
      case "alignSelf": {
        const hit = lookupClass(ALIGN_SELF_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "direction": {
        const hit = lookupClass(FLEX_DIRECTION_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "flexWrap":
      case "wrap": {
        const hit = lookupClass(FLEX_WRAP_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "gap": {
        applySpaceOrStyle(value, GAP_CLASSES, "gap", classes, setStyle);
        break;
      }
      case "position": {
        const hit = lookupClass(POSITION_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "top": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("top", resolved);
        break;
      }
      case "left": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("left", resolved);
        break;
      }
      case "right": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("right", resolved);
        break;
      }
      case "bottom": {
        const resolved = toCssSpace(
          isStyleObject(value) ? value["base"] : value,
        );
        if (resolved !== undefined) setStyle("bottom", resolved);
        break;
      }
      case "zIndex": {
        setStyle("zIndex", Number(value));
        break;
      }
      case "aspectRatio": {
        const hit = lookupClass(ASPECT_RATIO_CLASSES, String(value));
        if (hit) classes.push(hit);
        else setStyle("aspectRatio", String(value));
        break;
      }
      case "objectFit": {
        const hit = lookupClass(OBJECT_FIT_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "overflow": {
        const hit = lookupClass(OVERFLOW_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "overflowY": {
        const hit = lookupClass(OVERFLOW_Y_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "overflowX": {
        const hit = lookupClass(OVERFLOW_X_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "cursor": {
        const hit = lookupClass(CURSOR_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "transition": {
        if (isString(value) && value.includes("transform")) {
          classes.push(
            lookupClass(TRANSITION_PROPERTY_CLASSES, "transform") ?? "",
            lookupClass(TRANSITION_DURATION_CLASSES, "200ms") ?? "",
          );
        } else if (isString(value) && value.includes("color")) {
          classes.push(
            lookupClass(TRANSITION_PROPERTY_CLASSES, "colors") ?? "",
            lookupClass(TRANSITION_DURATION_CLASSES, "200ms") ?? "",
          );
        } else {
          classes.push(
            lookupClass(TRANSITION_PROPERTY_CLASSES, "all") ?? "",
            lookupClass(TRANSITION_DURATION_CLASSES, "200ms") ?? "",
          );
        }
        break;
      }
      case "transitionProperty": {
        const hit =
          lookupClass(TRANSITION_PROPERTY_CLASSES, String(value)) ??
          lookupClass(TRANSITION_PROPERTY_CLASSES, "all");
        if (hit) classes.push(hit);
        break;
      }
      case "transitionDuration": {
        const hit =
          lookupClass(TRANSITION_DURATION_CLASSES, String(value)) ??
          lookupClass(TRANSITION_DURATION_CLASSES, "200ms");
        if (hit) classes.push(hit);
        break;
      }
      case "rounded":
      case "borderRadius": {
        const hit = lookupClass(RADIUS_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "border": {
        if (value === "0" || value === "none") {
          classes.push(BORDER_WIDTH_CLASSES.all0);
        } else if (value === 4 || (isString(value) && value.includes("4"))) {
          classes.push(BORDER_WIDTH_CLASSES.all4);
          hasBorderWidth = true;
        } else {
          classes.push(BORDER_WIDTH_CLASSES.all1);
          hasBorderWidth = true;
        }
        break;
      }
      case "borderTop": {
        if (value === "0" || value === "none") {
          classes.push(BORDER_WIDTH_CLASSES.top0);
        } else {
          classes.push(BORDER_WIDTH_CLASSES.top1);
          hasBorderWidth = true;
        }
        break;
      }
      case "borderBottom": {
        if (value === "0" || value === "none") {
          classes.push(BORDER_WIDTH_CLASSES.bottom0);
        } else {
          classes.push(BORDER_WIDTH_CLASSES.bottom1);
          hasBorderWidth = true;
        }
        break;
      }
      case "borderLeft": {
        if (value === "0" || value === "none") {
          classes.push(BORDER_WIDTH_CLASSES.left0);
        } else {
          classes.push(BORDER_WIDTH_CLASSES.left1);
          hasBorderWidth = true;
        }
        break;
      }
      case "borderRight": {
        if (value === "0" || value === "none") {
          classes.push(BORDER_WIDTH_CLASSES.right0);
        } else {
          classes.push(BORDER_WIDTH_CLASSES.right1);
          hasBorderWidth = true;
        }
        break;
      }
      case "borderColor": {
        hasBorderColor = true;
        const hit = lookupClass(BORDER_COLOR_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "bg":
      case "backgroundColor": {
        const hit = lookupClass(BG_COLOR_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "shadow": {
        const hit = lookupClass(SHADOW_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "color": {
        const hit = lookupClass(TEXT_COLOR_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "fontSize":
      case "textStyle": {
        const hit = lookupClass(FONT_SIZE_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "fontWeight": {
        const hit = lookupClass(FONT_WEIGHT_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "fontStyle": {
        const hit = lookupClass(FONT_STYLE_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "textAlign": {
        const hit = lookupClass(TEXT_ALIGN_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "lineClamp": {
        const hit = lookupClass(LINE_CLAMP_CLASSES, String(value));
        if (hit) classes.push(hit);
        break;
      }
      case "opacity": {
        setStyle("opacity", Number(value));
        break;
      }
      case "_hover": {
        if (isStyleObject(value)) {
          const hoverColor = value["color"];
          if (hoverColor !== undefined && hoverColor !== null) {
            const hit = lookupClass(HOVER_COLOR_CLASSES, String(hoverColor));
            if (hit) classes.push(hit);
          }
        }
        break;
      }
      case "_groupHover": {
        if (isStyleObject(value)) {
          const hoverColor = value["color"];
          if (hoverColor !== undefined && hoverColor !== null) {
            const hit = lookupClass(
              GROUP_HOVER_COLOR_CLASSES,
              String(hoverColor),
            );
            if (hit) classes.push(hit);
          }
          const hoverFilter = value["filter"];
          if (hoverFilter === "brightness(0.75)") {
            classes.push(GROUP_HOVER_BRIGHTNESS_75_CLASS);
          }
        }
        break;
      }
      case "transform": {
        if (isString(value)) {
          setStyle("transform", value);
        }
        break;
      }
      default: {
        rest[key] = rawValue;
      }
    }
  }

  if (hasBorderWidth && !hasBorderColor) {
    classes.push(DEFAULT_BORDER_COLOR_CLASS);
  }

  const mergedStyle: React.CSSProperties | undefined =
    computedStyle && props.style
      ? { ...computedStyle, ...props.style }
      : (props.style ?? computedStyle);

  return { className: cx(classes, callerClassName), style: mergedStyle, rest };
}
