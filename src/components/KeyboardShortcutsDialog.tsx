import { Portal } from "@ark-ui/react";
import { useSyncExternalStore } from "react";
import { CloseButton } from "src/components/ui/button";
import { Dialog } from "src/components/ui/overlay";
import { css } from "src/styles/css";

const keyBadgeClass = css.class({
  backgroundColor: "$tone-100",
  borderRadius: "sm",
  paddingInline: 1.5,
  paddingBlock: 0.5,
  fontFamily: "mono",
  fontSize: "sm",
  _dark: { backgroundColor: "$tone-800" },
});

const backdropClass = css.class({
  position: "fixed",
  inset: 0,
  zIndex: "50",
  backgroundColor: "$black/50",
});

const positionerClass = css.class({
  position: "fixed",
  inset: 0,
  zIndex: "50",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 4,
});

const contentClass = css.class({
  maxWidth: "sm",
});

const tableClass = css.class({
  width: "full",
  fontSize: "sm",
});

const headRowClass = css.class({
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderColor: "$tone-200",
  textAlign: "left",
  _dark: { borderColor: "$tone-700" },
});

const thClass = css.class({
  paddingBottom: 2,
  fontWeight: "medium",
});

const thRightClass = css.class({
  paddingBottom: 2,
  textAlign: "right",
  fontWeight: "medium",
});

const bodyRowClass = css.class({
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderColor: "$tone-100",
  _dark: { borderColor: "$tone-800" },
  _last: { borderBottomWidth: 0 },
});

const tdClass = css.class({
  paddingBlock: 2,
});

const tdRightClass = css.class({
  paddingBlock: 2,
  textAlign: "right",
});

const keySequenceClass = css.class({
  display: "inline-flex",
  alignItems: "center",
  gap: 1,
});

const thenSeparatorClass = css.class({
  marginInline: 0.5,
  fontSize: "xs",
});

type Shortcut = {
  id: string;
  keys: string[];
  description: string;
};

type KeyboardShortcutsDialogProps = {
  onOpenChange: (details: { open: boolean }) => void;
  open: boolean;
};

const subscribe = (): (() => void) => () => {};

function isMacPlatform(): boolean {
  return (
    "navigator" in globalThis &&
    (navigator.platform?.toLowerCase().includes("mac") ||
      navigator.userAgent.toLowerCase().includes("mac"))
  );
}

function getShortcuts(modKey: string): Shortcut[] {
  return [
    { description: "Navigate to Posts", id: "posts", keys: ["G", "P"] },
    { description: "Navigate to Users", id: "users", keys: ["G", "U"] },
    { description: "Open search", id: "search-sequences", keys: ["G", "S"] },
    {
      description: "Focus or open search",
      id: "search-mod",
      keys: [modKey, "K"],
    },
    { description: "Show keyboard shortcuts", id: "help", keys: ["?"] },
    {
      description: "Seek previous frame (video)",
      id: "frame-back",
      keys: [","],
    },
    {
      description: "Seek next frame (video)",
      id: "frame-forward",
      keys: ["."],
    },
    { description: "Play or pause video", id: "video-play", keys: ["Space"] },
  ];
}

function KeyBadge({ children }: { children: React.ReactNode }) {
  return <span className={keyBadgeClass}>{children}</span>;
}

export function KeyboardShortcutsDialog({
  onOpenChange,
  open,
}: KeyboardShortcutsDialogProps) {
  const isMac = useSyncExternalStore(subscribe, isMacPlatform, () => false);
  const shortcuts = getShortcuts(isMac ? "⌘" : "Ctrl");
  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Portal>
        <Dialog.Backdrop className={backdropClass} />
        <Dialog.Positioner className={positionerClass}>
          <Dialog.Content className={contentClass}>
            <Dialog.Header>
              <Dialog.Title>Keyboard Shortcuts</Dialog.Title>
              <Dialog.CloseTrigger asChild>
                <CloseButton aria-label="Close keyboard shortcuts" size="sm" />
              </Dialog.CloseTrigger>
            </Dialog.Header>
            <Dialog.Body>
              <table className={tableClass}>
                <thead>
                  <tr className={headRowClass}>
                    <th className={thClass}>Shortcut</th>
                    <th className={thRightClass}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shortcuts.map((shortcut) => (
                    <tr className={bodyRowClass} key={shortcut.id}>
                      <td className={tdClass}>
                        <span className={keySequenceClass}>
                          {shortcut.keys.map((key, i) => (
                            <span className={keySequenceClass} key={key}>
                              <KeyBadge>{key}</KeyBadge>
                              {i < shortcut.keys.length - 1 && (
                                <span className={thenSeparatorClass}>then</span>
                              )}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className={tdRightClass}>{shortcut.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
