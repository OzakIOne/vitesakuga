import { Context, Effect, Layer, Schema } from "effect";
import { Actor, valueMachine } from "sigil/machine";

export const ColorModePreferenceSchema = Schema.Literals([
  "system",
  "light",
  "dark",
]);

export type ColorModePreference = typeof ColorModePreferenceSchema.Type;
export type ResolvedColorMode = "light" | "dark";

const STORAGE_KEY = "vitesakuga-theme";

const resolveMode = (preference: ColorModePreference): ResolvedColorMode => {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
};

const applyModeToDocument = (preference: ColorModePreference): void => {
  if (typeof document === "undefined") {
    return;
  }
  const resolved = resolveMode(preference);
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
};

const readStoredPreference = (): ColorModePreference => {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    return "system";
  }
  return "system";
};

const colorModeMachine = valueMachine({
  events: {
    Set: { preference: ColorModePreferenceSchema },
  },
  initial: "system" as ColorModePreference,
  name: "color-mode",
  on: {
    Set: (_, { preference }) => preference,
  },
  schema: ColorModePreferenceSchema,
});

export class ColorModeService extends Context.Service<
  ColorModeService,
  {
    readonly preference: () => ColorModePreference;
    readonly resolved: () => ResolvedColorMode;
    readonly setPreference: (preference: ColorModePreference) => void;
    readonly toggle: () => void;
  }
>()("vitesakuga/ColorModeService") {}

export const ColorModeLive: Layer.Layer<ColorModeService> = Layer.effect(
  ColorModeService,
  Effect.gen(function* () {
    const actor = yield* Actor.make(colorModeMachine);
    const initial = readStoredPreference();
    if (initial !== "system") {
      actor.send.Set({ preference: initial });
    }
    applyModeToDocument(initial);

    const setPreference = (preference: ColorModePreference): void => {
      actor.send.Set({ preference });
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STORAGE_KEY, preference);
        } catch {
          // ignore storage failures in private mode
        }
      }
      applyModeToDocument(preference);
    };

    const toggle = (): void => {
      const next: ColorModePreference =
        resolveMode(actor.value()) === "dark" ? "light" : "dark";
      setPreference(next);
    };

    return ColorModeService.of({
      preference: actor.value,
      resolved: () => resolveMode(actor.value()),
      setPreference,
      toggle,
    });
  }),
);
