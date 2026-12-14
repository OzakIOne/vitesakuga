/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Router } from "sigil/router";
import { css } from "src/styles/css";
import { IconButton } from "src/ui/button";
import { DialogModal } from "src/ui/overlay";

import { postsRoute, usersRoute } from "./route-defs";

const floatingButtonWrapClass = css.class({
  bottom: 4,
  left: 4,
  position: "fixed",
  zIndex: "50",
});

const keyBadgeClass = css.class({
  backgroundColor: "$tone-100",
  borderColor: "$tone-200",
  borderRadius: "sm",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-800",
  fontFamily: "mono",
  fontSize: "xs",
  paddingBlock: 0.5,
  paddingInline: 1.5,
  _dark: {
    backgroundColor: "$tone-800",
    borderColor: "$tone-700",
    color: "$tone-200",
  },
});

const tableClass = css.class({
  borderCollapse: "collapse",
  fontSize: "sm",
  width: "full",
});

const headRowClass = css.class({
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  textAlign: "left",
  _dark: {
    borderBottomColor: "$tone-700",
  },
});

const thClass = css.class({
  color: "$tone-700",
  fontWeight: "medium",
  paddingBottom: 2,
  _dark: {
    color: "$tone-300",
  },
});

const thRightClass = css.class({
  color: "$tone-700",
  fontWeight: "medium",
  paddingBottom: 2,
  textAlign: "right",
  _dark: {
    color: "$tone-300",
  },
});

const bodyRowClass = css.class({
  borderBottomColor: "$tone-100",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  _dark: {
    borderBottomColor: "$tone-800",
  },
  _last: {
    borderBottomWidth: 0,
  },
});

const tdClass = css.class({
  paddingBlock: 2,
});

const tdRightClass = css.class({
  color: "$tone-600",
  paddingBlock: 2,
  textAlign: "right",
  _dark: {
    color: "$tone-300",
  },
});

const keySequenceClass = css.class({
  alignItems: "center",
  display: "inline-flex",
  gap: 1,
});

const separatorClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  marginInline: 0.5,
  _dark: {
    color: "$tone-400",
  },
});

type ShortcutDef = {
  readonly description: string;
  readonly id: string;
  readonly keys: ReadonlyArray<string>;
  readonly separator: "then" | "+";
};

const isMacPlatform = (): boolean =>
  globalThis.navigator !== undefined &&
  (globalThis.navigator.platform?.toLowerCase().includes("mac") ||
    globalThis.navigator.userAgent.toLowerCase().includes("mac"));

const getShortcuts = (modKey: string): ReadonlyArray<ShortcutDef> => [
  {
    description: "Navigate to Posts",
    id: "posts",
    keys: ["G", "P"],
    separator: "then",
  },
  {
    description: "Navigate to Users",
    id: "users",
    keys: ["G", "U"],
    separator: "then",
  },
  {
    description: "Open search",
    id: "search-sequences",
    keys: ["G", "S"],
    separator: "then",
  },
  {
    description: "Focus or open search",
    id: "search-mod",
    keys: [modKey, "K"],
    separator: "+",
  },
  {
    description: "Show keyboard shortcuts",
    id: "help",
    keys: ["?"],
    separator: "+",
  },
  {
    description: "Seek previous frame (video)",
    id: "frame-back",
    keys: [","],
    separator: "+",
  },
  {
    description: "Seek next frame (video)",
    id: "frame-forward",
    keys: ["."],
    separator: "+",
  },
  {
    description: "Play or pause video",
    id: "video-play",
    keys: ["Space"],
    separator: "+",
  },
];

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
};

const focusSearchInput = (): boolean => {
  if (globalThis.document === undefined) {
    return false;
  }
  const input = globalThis.document.getElementById("search-input");
  if (input instanceof HTMLElement) {
    input.focus();
    return true;
  }
  return false;
};

const NavigationTargetSchema = Schema.Literals(["posts", "search", "users"]);

const shortcutsMachine = valueMachine({
  events: {
    Close: {},
    Open: {},
    Toggle: {},
  },
  initial: false,
  name: "global-shortcuts",
  on: {
    Close: () => false,
    Open: () => true,
    Toggle: (open) => !open,
  },
  schema: Schema.Boolean,
  task: {
    input: Schema.Struct({
      target: NavigationTargetSchema,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        if (input.target === "users") {
          yield* router.navigate(usersRoute);
          return;
        }
        yield* router.navigate(postsRoute);
        if (input.target === "search" && globalThis.window !== undefined) {
          globalThis.window.requestAnimationFrame(() => {
            focusSearchInput();
          });
        }
      }),
  },
});

export const GlobalShortcuts = () =>
  Effect.gen(function* () {
    const shortcuts = yield* useMachine(shortcutsMachine);

    if (globalThis.window !== undefined) {
      let pendingG = false;
      let gTimer: ReturnType<typeof setTimeout> | undefined;

      const clearPendingG = () => {
        pendingG = false;
        if (gTimer !== undefined) {
          clearTimeout(gTimer);
          gTimer = undefined;
        }
      };

      const focusOrOpenSearch = () => {
        if (focusSearchInput()) {
          return;
        }
        shortcuts.run({ target: "search" });
      };

      const onKeyDown = (event: KeyboardEvent) => {
        const key = event.key.toLowerCase();

        if ((event.metaKey || event.ctrlKey) && key === "k") {
          event.preventDefault();
          clearPendingG();
          focusOrOpenSearch();
          return;
        }

        if (isEditableTarget(event.target)) {
          clearPendingG();
          return;
        }

        if (event.metaKey || event.ctrlKey || event.altKey) {
          clearPendingG();
          return;
        }

        if (event.key === "?" || (event.shiftKey && event.key === "/")) {
          event.preventDefault();
          clearPendingG();
          shortcuts.send.Toggle();
          return;
        }

        if (pendingG) {
          clearPendingG();
          if (key === "p") {
            event.preventDefault();
            shortcuts.run({ target: "posts" });
            return;
          }
          if (key === "u") {
            event.preventDefault();
            shortcuts.run({ target: "users" });
            return;
          }
          if (key === "s") {
            event.preventDefault();
            focusOrOpenSearch();
            return;
          }
        }

        if (key === "g" && !event.shiftKey) {
          pendingG = true;
          gTimer = setTimeout(clearPendingG, 1000);
        }
      };

      globalThis.window.addEventListener("keydown", onKeyDown);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          clearPendingG();
          globalThis.window.removeEventListener("keydown", onKeyDown);
        }),
      );
    }

    const modKey = isMacPlatform() ? "⌘" : "Ctrl";
    const items = getShortcuts(modKey);

    return (
      <>
        <div class={floatingButtonWrapClass}>
          <IconButton
            aria-label="Keyboard shortcuts"
            onClick={() => shortcuts.send.Open()}
            rounded="full"
            size="xs"
            variant="outline"
          >
            ?
          </IconButton>
        </div>

        <DialogModal
          closeAriaLabel="Close keyboard shortcuts"
          onClose={() => shortcuts.send.Close()}
          open={shortcuts.value}
          size="sm"
          title="Keyboard Shortcuts"
        >
          <table class={tableClass}>
            <thead>
              <tr class={headRowClass}>
                <th class={thClass}>Shortcut</th>
                <th class={thRightClass}>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((shortcut) => (
                <tr class={bodyRowClass}>
                  <td class={tdClass}>
                    <span class={keySequenceClass}>
                      {shortcut.keys.map((k, index) => (
                        <span class={keySequenceClass}>
                          <span class={keyBadgeClass}>{k}</span>
                          {index < shortcut.keys.length - 1 && (
                            <span class={separatorClass}>
                              {shortcut.separator}
                            </span>
                          )}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td class={tdRightClass}>{shortcut.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DialogModal>
      </>
    );
  });
