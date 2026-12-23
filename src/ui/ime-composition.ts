const IME_PROCESS_KEY_CODE = 229;

export const isImeComposing = (event: KeyboardEvent): boolean =>
  event.isComposing ||
  // oxlint-disable-next-line typescript/no-deprecated -- Safari resets isComposing before the IME-confirming Enter keydown; keyCode 229 is the only signal left (WebKit bug 165004).
  event.keyCode === IME_PROCESS_KEY_CODE;
