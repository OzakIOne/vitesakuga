// @vitest-environment happy-dom
import { isImeComposing } from "src/ui/ime-composition";
import { describe, expect, it } from "vitest";

describe("isImeComposing", () => {
  it("treats an Enter that confirms an IME candidate as composing", () => {
    expect(
      isImeComposing(
        new KeyboardEvent("keydown", { isComposing: true, key: "Enter" }),
      ),
    ).toBe(true);
  });

  it("treats Safari's out-of-order confirming Enter (keyCode 229) as composing", () => {
    expect(
      isImeComposing(
        new KeyboardEvent("keydown", { key: "Enter", keyCode: 229 }),
      ),
    ).toBe(true);
  });

  it("lets a plain Enter through", () => {
    expect(
      isImeComposing(
        new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }),
      ),
    ).toBe(false);
  });
});
