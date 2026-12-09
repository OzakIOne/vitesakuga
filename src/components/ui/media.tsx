import { Avatar as ArkAvatar } from "@ark-ui/react";
import * as React from "react";
import { css } from "src/styles/css";

import {
  classToken,
  cx,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

type ImageProps = React.ImgHTMLAttributes<HTMLImageElement> & ChakraStyleProps;

export function Image({
  alt,
  decoding = "async",
  loading = "lazy",
  ...props
}: ImageProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <img
      alt={alt ?? ""}
      className={cx(className)}
      decoding={decoding}
      loading={loading}
      style={style}
      {...(rest as React.ImgHTMLAttributes<HTMLImageElement>)}
    />
  );
}

type AvatarSize = "2xl" | "xl" | "lg" | "md" | "sm" | "xs";

const AVATAR_SIZES = {
  "2xl": css.class({
    height: 24,
    width: 24,
    fontSize: "4xl",
    lineHeight: "2.5rem",
  }),
  xl: css.class({
    height: 16,
    width: 16,
    fontSize: "2xl",
    lineHeight: "2rem",
  }),
  lg: css.class({
    height: 12,
    width: 12,
    fontSize: "xl",
    lineHeight: "1.75rem",
  }),
  md: css.class({
    height: 10,
    width: 10,
    fontSize: "lg",
    lineHeight: "1.75rem",
  }),
  sm: css.class({
    height: 8,
    width: 8,
    fontSize: "base",
    lineHeight: "1.5rem",
  }),
  xs: css.class({ height: 6, width: 6, fontSize: "xs", lineHeight: "1rem" }),
} satisfies Record<AvatarSize, string>;

const avatarRootClass = css.class({
  position: "relative",
  display: "inline-flex",
  flexShrink: 0,
  overflow: "hidden",
  borderRadius: "full",
  backgroundColor: "$tone-200",
});

const avatarImageClass = css.class({
  height: "full",
  width: "full",
  objectFit: "cover",
});

const avatarFallbackClass = css.class({
  display: "flex",
  height: "full",
  width: "full",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "$tone-200",
  fontWeight: "medium",
  color: "$tone-700",
  _dark: {
    backgroundColor: "$tone-700",
    color: "$tone-200",
  },
});

const avatarGroupClass = css.class({
  display: "flex",
  alignItems: "center",
});

const cardRootClass = css.class({
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  backgroundColor: "$white",
  boxShadow: "sm",
  _dark: {
    borderColor: "$tone-700",
    backgroundColor: "$tone-800",
  },
});

const cardBodyClass = css.class({
  padding: 4,
});

export const Avatar = {
  Root: (
    props: React.ComponentProps<typeof ArkAvatar.Root> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: size comes from a caller-supplied prop; the fallback covers keys absent from the literal size map, keeping the lookup total.
    const size = (props["size"] as string | undefined) ?? "md";
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkAvatar.Root
        className={cx(
          avatarRootClass,
          classToken(AVATAR_SIZES, size, "md"),
          className,
        )}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkAvatar.Root>)}
      />
    );
  },
  Image: (
    props: React.ComponentProps<typeof ArkAvatar.Image> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // An empty string src re-downloads the page URL as the "image";
    // normalize it so the fallback avatar renders instead.
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    const { alt, src, ...others } = rest as React.ComponentProps<
      typeof ArkAvatar.Image
    >;
    return (
      <ArkAvatar.Image
        alt={alt ?? ""}
        className={cx(avatarImageClass, className)}
        src={src || undefined}
        style={style}
        {...others}
      />
    );
  },
  Fallback: (
    props: React.ComponentProps<typeof ArkAvatar.Fallback> &
      ChakraStyleProps & { name?: string },
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
    return (
      <ArkAvatar.Fallback
        className={cx(avatarFallbackClass, className)}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkAvatar.Fallback>)}
      />
    );
  },
};

export function AvatarGroup(
  props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps,
) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <div
      className={cx("avatar-group", avatarGroupClass, className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLDivElement>)}
    />
  );
}

export const Card = {
  Root: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(cardRootClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  Body: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(cardBodyClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
};
