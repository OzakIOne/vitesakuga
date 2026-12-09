import { Progress as ArkProgress } from "@ark-ui/react";
import * as React from "react";
import { LuCircleAlert, LuCircleCheck, LuTriangleAlert } from "react-icons/lu";
import { css } from "src/styles/css";

import {
  PALETTE_OUTLINE,
  PALETTE_SOLID,
  PALETTE_SUBTLE,
  type Palette,
} from "./palette";
import {
  classToken,
  cx,
  useChakraProps,
  type ChakraStyleProps,
} from "./ui-utils";

type BadgeSize = "xs" | "sm" | "lg";

const BADGE_SIZES = {
  xs: css.class({
    paddingInline: 1.5,
    paddingBlock: 0.5,
    fontSize: "0.65rem",
  }),
  sm: css.class({
    paddingInline: 2,
    paddingBlock: 0.5,
    fontSize: "xs",
    lineHeight: "1rem",
  }),
  lg: css.class({
    paddingInline: 2.5,
    paddingBlock: 1,
    fontSize: "sm",
    lineHeight: "1.25rem",
  }),
} satisfies Record<BadgeSize, string>;

const badgeBaseClass = css.class({
  display: "inline-flex",
  alignItems: "center",
  gap: 1,
  borderRadius: "md",
  fontWeight: "medium",
});

const spinnerBaseClass = css.class({
  display: "inline-block",
  animation: "spin 1s linear infinite",
  borderRadius: "full",
  borderStyle: "solid",
  borderColor: "currentColor",
  borderTopColor: "transparent",
});

const SPINNER_SIZES = {
  xs: css.class({ height: 3, width: 3, borderWidth: "1px" }),
  sm: css.class({ height: 4, width: 4, borderWidth: "2px" }),
  md: css.class({ height: 6, width: 6, borderWidth: "2px" }),
  lg: css.class({ height: 8, width: 8, borderWidth: "4px" }),
};

const skeletonClass = css.class({
  animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
  borderRadius: "sm",
  backgroundColor: "$tone-200",
  _dark: { backgroundColor: "$tone-700" },
});

const progressLabelClass = css.class({
  marginBottom: 1,
  fontSize: "sm",
  lineHeight: "1.25rem",
  fontWeight: "medium",
});

const progressValueTextClass = css.class({
  fontSize: "sm",
  lineHeight: "1.25rem",
});

const progressTrackClass = css.class({
  backgroundColor: "$tone-200",
  height: 2,
  width: "full",
  overflow: "hidden",
  borderRadius: "full",
  _dark: { backgroundColor: "$tone-700" },
});

const progressRangeClass = css.class({
  backgroundColor: "$accent-600",
  height: "full",
  borderRadius: "full",
  transitionProperty: "width",
  transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
  transitionDuration: "150ms",
});

const alertRootClass = css.class({
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  padding: 4,
});

const ALERT_STATUS_CLASSES = {
  error: css.class({
    borderColor: "$danger-200",
    backgroundColor: "$danger-50",
    color: "$danger-800",
    _dark: {
      borderColor: "$danger-900",
      backgroundColor: "$danger-950/40",
      color: "$danger-200",
    },
  }),
  success: css.class({
    borderColor: "$success-200",
    backgroundColor: "$success-50",
    color: "$success-800",
    _dark: {
      borderColor: "$success-900",
      backgroundColor: "$success-950/40",
      color: "$success-200",
    },
  }),
  info: css.class({
    borderColor: "$accent-200",
    backgroundColor: "$accent-50",
    color: "$accent-800",
    _dark: {
      borderColor: "$accent-900",
      backgroundColor: "$accent-950/40",
      color: "$accent-200",
    },
  }),
  warning: css.class({
    borderColor: "$warning-200",
    backgroundColor: "$warning-50",
    color: "$warning-800",
    _dark: {
      borderColor: "$warning-900",
      backgroundColor: "$warning-950/40",
      color: "$warning-200",
    },
  }),
};

const alertContentClass = css.class({
  display: "flex",
  alignItems: "flex-start",
  gap: 3,
});

const alertIndicatorBaseClass = css.class({
  marginTop: 0.5,
  height: 5,
  width: 5,
  flexShrink: 0,
});

const ALERT_ICON_CLASSES = {
  error: css.class({
    color: "$danger-600",
    _dark: { color: "$danger-400" },
  }),
  success: css.class({
    color: "$success-600",
    _dark: { color: "$success-400" },
  }),
  info: css.class({
    color: "$accent-600",
    _dark: { color: "$accent-400" },
  }),
  warning: css.class({
    color: "$warning-600",
    _dark: { color: "$warning-400" },
  }),
};

const alertTitleClass = css.class({
  fontWeight: "semibold",
});

const alertDescriptionClass = css.class({
  marginTop: 1,
  fontSize: "sm",
  lineHeight: "1.25rem",
});

const dataListRootClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  fontSize: "sm",
  lineHeight: "1.25rem",
});

const dataListItemClass = css.class({
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 2,
});

const dataListLabelClass = css.class({
  color: "$tone-600",
  _dark: { color: "$tone-400" },
});

const dataListValueClass = css.class({
  minWidth: 0,
  overflowWrap: "break-word",
  fontWeight: "medium",
});

type BadgeProps = {
  variant?: "subtle" | "solid" | "outline";
  colorScheme?: Palette;
  colorPalette?: Palette;
  size?: string;
} & React.HTMLAttributes<HTMLSpanElement> &
  ChakraStyleProps;

export function Badge({
  variant = "subtle",
  colorScheme,
  colorPalette,
  size = "sm",
  ...props
}: BadgeProps) {
  const { className, style, rest } = useChakraProps(props);
  const palette = colorPalette ?? colorScheme ?? "gray";
  const paletteClasses = {
    subtle: PALETTE_SUBTLE[palette],
    solid: PALETTE_SOLID[palette],
    outline: PALETTE_OUTLINE[palette],
  }[variant];
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <span
      className={cx(
        badgeBaseClass,
        classToken(BADGE_SIZES, size, "sm"),
        paletteClasses,
        className,
      )}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLSpanElement>)}
    />
  );
}

type SpinnerProps = {
  size?: string;
  color?: string;
} & React.HTMLAttributes<HTMLSpanElement> &
  ChakraStyleProps;

export function Spinner({ size = "md", color, ...props }: SpinnerProps) {
  const { className, style, rest } = useChakraProps({
    ...props,
    color: color ?? "gray.600",
  });
  const box =
    size === "xs"
      ? SPINNER_SIZES.xs
      : size === "sm"
        ? SPINNER_SIZES.sm
        : size === "lg"
          ? SPINNER_SIZES.lg
          : SPINNER_SIZES.md;
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <output
      aria-label="Loading"
      className={cx(spinnerBaseClass, box, className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLSpanElement>)}
    />
  );
}

type SkeletonProps = React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps;

export function Skeleton(props: SkeletonProps) {
  const { className, style, rest } = useChakraProps(props);
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
  return (
    <div
      aria-hidden="true"
      className={cx(skeletonClass, className)}
      style={style}
      {...(rest as React.HTMLAttributes<HTMLDivElement>)}
    />
  );
}

export const Progress = {
  Root: ({
    striped,
    ...props
  }: { striped?: boolean } & React.ComponentProps<typeof ArkProgress.Root> &
    ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style;
    // remaining props match Ark's progress root contract.
    return (
      <ArkProgress.Root
        className={className}
        data-striped={striped || undefined}
        style={style}
        {...(rest as React.ComponentProps<typeof ArkProgress.Root>)}
      />
    );
  },
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
  Label: (
    props: React.ComponentProps<typeof ArkProgress.Label> & ChakraStyleProps,
  ) => (
    <ArkProgress.Label
      className={progressLabelClass}
      {...(props as React.ComponentProps<typeof ArkProgress.Label>)}
    />
  ),
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
  ValueText: (
    props: React.ComponentProps<typeof ArkProgress.ValueText> &
      ChakraStyleProps,
  ) => (
    <ArkProgress.ValueText
      className={progressValueTextClass}
      {...(props as React.ComponentProps<typeof ArkProgress.ValueText>)}
    />
  ),
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
  Track: (
    props: React.ComponentProps<typeof ArkProgress.Track> & ChakraStyleProps,
  ) => (
    <ArkProgress.Track
      className={progressTrackClass}
      {...(props as React.ComponentProps<typeof ArkProgress.Track>)}
    />
  ),
  // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed Ark component.
  Range: (
    props: React.ComponentProps<typeof ArkProgress.Range> & ChakraStyleProps,
  ) => (
    <ArkProgress.Range
      className={progressRangeClass}
      {...(props as React.ComponentProps<typeof ArkProgress.Range>)}
    />
  ),
};

type AlertProps = {
  ref?: React.Ref<HTMLDivElement>;
  status?: "error" | "success" | "info" | "warning";
} & React.HTMLAttributes<HTMLDivElement> &
  ChakraStyleProps;

export const Alert = {
  Root: ({ status = "error", ...props }: AlertProps) => {
    const { className, style, rest } = useChakraProps(props);
    const statusClasses = ALERT_STATUS_CLASSES[status];
    // Errors/warnings are urgent and should interrupt (role="alert");
    // success/info updates are announced politely (role="status").
    const role =
      status === "error" || status === "warning" ? "alert" : "status";
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(alertRootClass, statusClasses, className)}
        role={role}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  Content: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(alertContentClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  Indicator: ({ status = "error" }: { status?: AlertProps["status"] }) => {
    const Icon =
      status === "success"
        ? LuCircleCheck
        : status === "warning"
          ? LuTriangleAlert
          : LuCircleAlert;
    const iconClasses = ALERT_ICON_CLASSES[status ?? "error"];
    return (
      <Icon
        aria-hidden="true"
        className={cx(alertIndicatorBaseClass, iconClasses)}
      />
    );
  },
  Title: (
    props: React.HTMLAttributes<HTMLHeadingElement> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <p
        className={cx(alertTitleClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLHeadingElement>)}
      />
    );
  },
  Description: (
    props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(alertDescriptionClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
};

export const DataList = {
  Root: ({
    orientation: _orientation,
    ...props
  }: { orientation?: string } & React.HTMLAttributes<HTMLDListElement> &
    ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <dl
        className={cx(dataListRootClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDListElement>)}
      />
    );
  },
  Item: (props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <div
        className={cx(dataListItemClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  ItemLabel: (
    props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <dt
        className={cx(dataListLabelClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
  ItemValue: (
    props: React.HTMLAttributes<HTMLDivElement> & ChakraStyleProps,
  ) => {
    const { className, style, rest } = useChakraProps(props);
    // SAFETY: useChakraProps strips Chakra style props into className/style; remaining rest props spread onto the typed native element.
    return (
      <dd
        className={cx(dataListValueClass, className)}
        style={style}
        {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      />
    );
  },
};
