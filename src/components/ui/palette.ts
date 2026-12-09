import { css } from "src/styles/css";

export type Palette = "blue" | "gray" | "red" | "green" | "orange";

export const PALETTE_SOLID = {
  blue: css.class({
    backgroundColor: "$accent-600",
    color: "$white",
    _hover: { backgroundColor: "$accent-700" },
    _focusVisible: { outlineColor: "$accent-600/40" },
  }),
  gray: css.class({
    backgroundColor: "$tone-900",
    color: "$white",
    _hover: { backgroundColor: "$tone-800" },
    _focusVisible: { outlineColor: "$tone-900/40" },
  }),
  red: css.class({
    backgroundColor: "$danger-600",
    color: "$white",
    _hover: { backgroundColor: "$danger-700" },
    _focusVisible: { outlineColor: "$danger-600/40" },
  }),
  green: css.class({
    backgroundColor: "$success-600",
    color: "$white",
    _hover: { backgroundColor: "$success-700" },
    _focusVisible: { outlineColor: "$success-600/40" },
  }),
  orange: css.class({
    backgroundColor: "$warning-600",
    color: "$white",
    _hover: { backgroundColor: "$warning-700" },
    _focusVisible: { outlineColor: "$warning-600/40" },
  }),
} satisfies Record<Palette, string>;

export const PALETTE_OUTLINE = {
  blue: css.class({
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "$accent-600",
    color: "$accent-700",
    _hover: { backgroundColor: "$accent-50" },
    _focusVisible: { outlineColor: "$accent-600/40" },
    _dark: {
      borderColor: "$accent-500",
      color: "$accent-300",
      _hover: { backgroundColor: "$accent-950" },
    },
  }),
  gray: css.class({
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "$tone-300",
    color: "$tone-700",
    _hover: { backgroundColor: "$tone-100" },
    _focusVisible: { outlineColor: "$tone-400/40" },
    _dark: {
      borderColor: "$tone-600",
      color: "$tone-300",
      _hover: { backgroundColor: "$tone-800" },
    },
  }),
  red: css.class({
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "$danger-600",
    color: "$danger-700",
    _hover: { backgroundColor: "$danger-50" },
    _focusVisible: { outlineColor: "$danger-600/40" },
    _dark: {
      borderColor: "$danger-500",
      color: "$danger-300",
      _hover: { backgroundColor: "$danger-950" },
    },
  }),
  green: css.class({
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "$success-600",
    color: "$success-700",
    _hover: { backgroundColor: "$success-50" },
    _focusVisible: { outlineColor: "$success-600/40" },
    _dark: {
      borderColor: "$success-500",
      color: "$success-300",
      _hover: { backgroundColor: "$success-950" },
    },
  }),
  orange: css.class({
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "$warning-600",
    color: "$warning-700",
    _hover: { backgroundColor: "$warning-50" },
    _focusVisible: { outlineColor: "$warning-600/40" },
    _dark: {
      borderColor: "$warning-500",
      color: "$warning-300",
      _hover: { backgroundColor: "$warning-950" },
    },
  }),
} satisfies Record<Palette, string>;

export const PALETTE_GHOST = {
  blue: css.class({
    color: "$accent-700",
    _hover: { backgroundColor: "$accent-50" },
    _focusVisible: { outlineColor: "$accent-600/40" },
    _dark: {
      color: "$accent-300",
      _hover: { backgroundColor: "$accent-950" },
    },
  }),
  gray: css.class({
    color: "$tone-700",
    _hover: { backgroundColor: "$tone-100" },
    _focusVisible: { outlineColor: "$tone-400/40" },
    _dark: {
      color: "$tone-300",
      _hover: { backgroundColor: "$tone-800" },
    },
  }),
  red: css.class({
    color: "$danger-700",
    _hover: { backgroundColor: "$danger-50" },
    _focusVisible: { outlineColor: "$danger-600/40" },
    _dark: {
      color: "$danger-300",
      _hover: { backgroundColor: "$danger-950" },
    },
  }),
  green: css.class({
    color: "$success-700",
    _hover: { backgroundColor: "$success-50" },
    _focusVisible: { outlineColor: "$success-600/40" },
    _dark: {
      color: "$success-300",
      _hover: { backgroundColor: "$success-950" },
    },
  }),
  orange: css.class({
    color: "$warning-700",
    _hover: { backgroundColor: "$warning-50" },
    _focusVisible: { outlineColor: "$warning-600/40" },
    _dark: {
      color: "$warning-300",
      _hover: { backgroundColor: "$warning-950" },
    },
  }),
} satisfies Record<Palette, string>;

export const PALETTE_SUBTLE = {
  blue: css.class({
    backgroundColor: "$accent-100",
    color: "$accent-800",
    _hover: { backgroundColor: "$accent-200" },
    _focusVisible: { outlineColor: "$accent-600/40" },
    _dark: {
      backgroundColor: "$accent-950",
      color: "$accent-300",
      _hover: { backgroundColor: "$accent-900" },
    },
  }),
  gray: css.class({
    backgroundColor: "$tone-100",
    color: "$tone-800",
    _hover: { backgroundColor: "$tone-200" },
    _focusVisible: { outlineColor: "$tone-400/40" },
    _dark: {
      backgroundColor: "$tone-800",
      color: "$tone-200",
      _hover: { backgroundColor: "$tone-700" },
    },
  }),
  red: css.class({
    backgroundColor: "$danger-100",
    color: "$danger-800",
    _hover: { backgroundColor: "$danger-200" },
    _focusVisible: { outlineColor: "$danger-600/40" },
    _dark: {
      backgroundColor: "$danger-950",
      color: "$danger-300",
      _hover: { backgroundColor: "$danger-900" },
    },
  }),
  green: css.class({
    backgroundColor: "$success-100",
    color: "$success-800",
    _hover: { backgroundColor: "$success-200" },
    _focusVisible: { outlineColor: "$success-600/40" },
    _dark: {
      backgroundColor: "$success-950",
      color: "$success-300",
      _hover: { backgroundColor: "$success-900" },
    },
  }),
  orange: css.class({
    backgroundColor: "$warning-100",
    color: "$warning-800",
    _hover: { backgroundColor: "$warning-200" },
    _focusVisible: { outlineColor: "$warning-600/40" },
    _dark: {
      backgroundColor: "$warning-950",
      color: "$warning-300",
      _hover: { backgroundColor: "$warning-900" },
    },
  }),
} satisfies Record<Palette, string>;
