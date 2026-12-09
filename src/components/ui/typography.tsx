import * as React from "react";
import { css } from "src/styles/css";

import {
  classToken,
  cx,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

type TextProps = {
  as?: React.ElementType;
} & React.HTMLAttributes<HTMLElement> &
  ChakraStyleProps;

type HeadingSize = "4xl" | "3xl" | "2xl" | "xl" | "lg" | "md" | "sm" | "xs";

const HEADING_SIZES = {
  "4xl": css.class({ fontSize: "4xl", lineHeight: "2.5rem" }),
  "3xl": css.class({ fontSize: "3xl", lineHeight: "2.25rem" }),
  "2xl": css.class({ fontSize: "2xl", lineHeight: "2rem" }),
  xl: css.class({ fontSize: "2xl", lineHeight: "2rem" }),
  lg: css.class({ fontSize: "xl", lineHeight: "1.75rem" }),
  md: css.class({ fontSize: "lg", lineHeight: "1.75rem" }),
  sm: css.class({ fontSize: "base", lineHeight: "1.5rem" }),
  xs: css.class({ fontSize: "sm", lineHeight: "1.25rem" }),
} satisfies Record<HeadingSize, string>;

const headingBalanceClass = css.class({
  textWrap: "balance",
});

const linkClass = css.class({
  _hover: { textDecoration: "underline" },
});

export function Text({ as = "p", ...props }: TextProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: `as` is an ElementType prop; pretending it is the generic ElementType keeps the cast sound for any caller-supplied tag.
  const Component = as as React.ElementType;
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <Component
      className={cx(className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

export function Heading({
  as = "h2",
  size = "xl",
  ...props
}: TextProps & { size?: string }) {
  const { className, style, rest } = useChakraProps({
    ...props,
    fontWeight: "bold",
  });
  // SAFETY: `as` is an ElementType prop; pretending it is the generic ElementType keeps the cast sound for any caller-supplied tag.
  const Component = as as React.ElementType;
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <Component
      className={cx(
        headingBalanceClass,
        classToken(HEADING_SIZES, size, "xl"),
        className,
      )}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

type LinkProps = {
  href?: string;
  download?: string;
  target?: string;
  rel?: string;
} & React.HTMLAttributes<HTMLAnchorElement> &
  ChakraStyleProps;

export function Link({ children, ...props }: LinkProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    color: props.color ?? "blue.600",
  });
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <a
      className={cx(linkClass, className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLAnchorElement>)}
    >
      {children}
    </a>
  );
}
