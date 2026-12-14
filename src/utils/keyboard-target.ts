const EDITABLE_SELECTOR = "input, textarea, select";

export const isEditableTarget = (target: EventTarget | null): boolean =>
  globalThis.HTMLElement !== undefined &&
  target instanceof HTMLElement &&
  (target.matches(EDITABLE_SELECTOR) || target.isContentEditable);
