import * as React from "react";
import { css } from "src/styles/css";

import {
  asDivProps,
  cx,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

type BoxProps = React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps;

const GRID_COLS_BASE = {
  "1": css.class({ gridTemplateColumns: "repeat(1, minmax(0, 1fr))" }),
  "2": css.class({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }),
  "3": css.class({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }),
  "4": css.class({ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }),
  "5": css.class({ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }),
} satisfies Record<string, string>;

const GRID_COLS_SM = {
  "1": css.class({ sm: { gridTemplateColumns: "repeat(1, minmax(0, 1fr))" } }),
  "2": css.class({ sm: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } }),
  "3": css.class({ sm: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" } }),
  "4": css.class({ sm: { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } }),
  "5": css.class({ sm: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" } }),
} satisfies Record<string, string>;

const GRID_COLS_MD = {
  "1": css.class({ md: { gridTemplateColumns: "repeat(1, minmax(0, 1fr))" } }),
  "2": css.class({ md: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } }),
  "3": css.class({ md: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" } }),
  "4": css.class({ md: { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } }),
  "5": css.class({ md: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" } }),
} satisfies Record<string, string>;

const GRID_COLS_LG = {
  "1": css.class({ lg: { gridTemplateColumns: "repeat(1, minmax(0, 1fr))" } }),
  "2": css.class({ lg: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } }),
  "3": css.class({ lg: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" } }),
  "4": css.class({ lg: { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } }),
  "5": css.class({ lg: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" } }),
} satisfies Record<string, string>;

const GRID_COLS_XL = {
  "1": css.class({ xl: { gridTemplateColumns: "repeat(1, minmax(0, 1fr))" } }),
  "2": css.class({ xl: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } }),
  "3": css.class({ xl: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" } }),
  "4": css.class({ xl: { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } }),
  "5": css.class({ xl: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" } }),
} satisfies Record<string, string>;

const GRID_COLS_BY_BP = {
  base: GRID_COLS_BASE,
  sm: GRID_COLS_SM,
  md: GRID_COLS_MD,
  lg: GRID_COLS_LG,
  xl: GRID_COLS_XL,
} satisfies Record<string, Record<string, string>>;

function lookupGridCol(
  byBp: Record<string, Record<string, string>>,
  bp: string,
  count: string,
): string | undefined {
  return byBp[bp]?.[count];
}

function parseColumnCount(value: string): string | undefined {
  if (value === "1fr") return "1";
  const match = value.match(/^repeat\((\d+)/);
  if (match) return match[1];
  if (/^\d+$/.test(value)) return value;
  return undefined;
}

export function Box(props: BoxProps) {
  const { className, style, rest } = useChakraProps(props);
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

export function Flex(props: BoxProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "flex",
  });
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

export function Center(props: BoxProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  });
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

export function Container(props: BoxProps) {
  const maxW = props.maxW;
  const { className, style, rest } = useChakraProps({
    ...props,
    maxW: maxW ?? "xl",
    mx: "auto",
    px: "4",
    w: "full",
  });
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

type StackProps = BoxProps;

export function Stack({
  direction = "column",
  gap = 2,
  align,
  justify,
  wrap,
  ...props
}: StackProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "flex",
    alignItems: align,
    direction,
    flexWrap: wrap,
    gap,
    justifyContent: justify,
  });
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

export function HStack({ gap = 2, align = "center", ...props }: StackProps) {
  return <Stack align={align} direction="row" gap={gap} {...props} />;
}

export function VStack({ gap = 2, align = "center", ...props }: StackProps) {
  return <Stack align={align} direction="column" gap={gap} {...props} />;
}

type ResponsiveColumns = string | number | Record<string, string | number>;

function isResponsiveColumns(
  value: ResponsiveColumns | undefined,
): value is Record<string, string | number> {
  return typeof value === "object" && value !== null;
}

function mapResponsiveGridColumns(value: ResponsiveColumns | undefined) {
  if (value === undefined) {
    return { className: "", inlineTemplateColumns: undefined };
  }
  if (isResponsiveColumns(value)) {
    const classes: string[] = [];
    for (const [bp, v] of Object.entries(value)) {
      const count = parseColumnCount(String(v));
      const hit = count ? lookupGridCol(GRID_COLS_BY_BP, bp, count) : undefined;
      if (hit) classes.push(hit);
    }
    return { className: cx(classes), inlineTemplateColumns: undefined };
  }
  const str = String(value);
  const count = parseColumnCount(str);
  const hit = count ? lookupGridCol(GRID_COLS_BY_BP, "base", count) : undefined;
  if (hit) return { className: hit, inlineTemplateColumns: undefined };
  return { className: "", inlineTemplateColumns: str };
}

export function Grid(
  props: BoxProps & { templateColumns?: ResponsiveColumns },
) {
  const { templateColumns, ...restProps } = props;
  const { className, style, rest } = useChakraProps({
    ...restProps,
    display: "grid",
  });
  const mapped = mapResponsiveGridColumns(templateColumns);
  const mergedStyle = mapped.inlineTemplateColumns
    ? { gridTemplateColumns: mapped.inlineTemplateColumns, ...style }
    : style;
  return (
    <div
      className={cx(mapped.className, className)}
      style={mergedStyle}
      {...asDivProps(rest)}
    />
  );
}

export function GridItem(props: BoxProps) {
  return <Box {...props} />;
}

export function SimpleGrid({
  columns,
  ...props
}: BoxProps & { columns?: ResponsiveColumns }) {
  const mapped = mapResponsiveGridColumns(columns);
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "grid",
  });
  const mergedStyle = mapped.inlineTemplateColumns
    ? { gridTemplateColumns: mapped.inlineTemplateColumns, ...style }
    : style;
  return (
    <div
      className={cx(mapped.className, className)}
      style={mergedStyle}
      {...asDivProps(rest)}
    />
  );
}

export function Wrap(props: BoxProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  });
  return <div className={cx(className)} style={style} {...asDivProps(rest)} />;
}

export function Group({
  attached,
  ...props
}: BoxProps & { attached?: boolean }) {
  const { className, style, rest } = useChakraProps({
    ...props,
    display: "inline-flex",
    alignItems: "stretch",
  });
  return (
    <div
      className={cx(attached && "attached-group", className)}
      style={style}
      {...asDivProps(rest)}
    />
  );
}
