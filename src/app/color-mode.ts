import { Context, Effect, Layer, Schema } from "effect";
import { Actor, valueMachine } from "sigil/machine";

export const ColorModePreferenceSchema = Schema.Literals([
  "system",
  "light",
  "dark",
]);

export type ColorModePreference = typeof ColorModePreferenceSchema.Type;
export type ResolvedColorMode = "light" | "dark";

export const COLOR_MODE_OPTIONS = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
] as const;

const STORAGE_KEY = "vitesakuga-theme";
const LEGACY_STORAGE_KEY = "theme";

const resolveMode = (preference: ColorModePreference): ResolvedColorMode => {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  if (
    globalThis.window !== undefined &&
    globalThis.window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
};

const suppressTransitionsBriefly = (): void => {
  if (globalThis.document === undefined || globalThis.window === undefined) {
    return;
  }
  const style = globalThis.document.createElement("style");
  style.appendChild(
    globalThis.document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}",
    ),
  );
  globalThis.document.head.appendChild(style);
  void globalThis.window.getComputedStyle(globalThis.document.body);
  globalThis.window.setTimeout(() => {
    style.remove();
  }, 1);
};

const applyModeToDocument = (
  preference: ColorModePreference,
  disableTransitions = false,
): void => {
  if (globalThis.document === undefined) {
    return;
  }
  if (disableTransitions) {
    suppressTransitionsBriefly();
  }
  const resolved = resolveMode(preference);
  const root = globalThis.document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
};

const readStoredPreference = (): ColorModePreference => {
  if (globalThis.window === undefined) {
    return "system";
  }
  try {
    const raw =
      globalThis.window.localStorage.getItem(STORAGE_KEY) ??
      globalThis.window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    return "system";
  }
  return "system";
};

const initialPreference: ColorModePreference = "system";

const colorModeMachine = valueMachine({
  events: {
    Set: { preference: ColorModePreferenceSchema },
  },
  initial: initialPreference,
  name: "color-mode",
  on: {
    Set: (_, { preference }) => preference,
  },
  schema: ColorModePreferenceSchema,
});

export class ColorModeService extends Context.Service<
  ColorModeService,
  {
    readonly cycle: () => void;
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
    applyModeToDocument(initial, false);

    if (globalThis.window !== undefined) {
      const mql = globalThis.window.matchMedia("(prefers-color-scheme: dark)");
      const handleMediaChange = () => {
        if (actor.value() === "system") {
          applyModeToDocument("system", true);
        }
      };
      mql.addEventListener("change", handleMediaChange);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          mql.removeEventListener("change", handleMediaChange);
        }),
      );
    }

    const setPreference = (preference: ColorModePreference): void => {
      actor.send.Set({ preference });
      if (globalThis.window !== undefined) {
        try {
          globalThis.window.localStorage.setItem(STORAGE_KEY, preference);
        } catch {
          // ignore storage failures in private mode
        }
      }
      applyModeToDocument(preference, true);
    };

    const cycle = (): void => {
      const current = actor.value();
      const next: ColorModePreference =
        current === "light" ? "dark" : current === "dark" ? "system" : "light";
      setPreference(next);
    };

    const toggle = (): void => {
      const next: ColorModePreference =
        resolveMode(actor.value()) === "dark" ? "light" : "dark";
      setPreference(next);
    };

    return ColorModeService.of({
      cycle,
      preference: actor.value,
      resolved: () => resolveMode(actor.value()),
      setPreference,
      toggle,
    });
  }),
);
