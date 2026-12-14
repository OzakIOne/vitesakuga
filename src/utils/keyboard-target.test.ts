// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { isEditableTarget } from "./keyboard-target";

const create = (html: string): Element | null => {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host.firstElementChild;
};

describe("isEditableTarget", () => {
  it("treats form fields and contenteditable regions as editable", () => {
    expect(isEditableTarget(create("<input />"))).toBe(true);
    expect(isEditableTarget(create("<textarea></textarea>"))).toBe(true);
    expect(isEditableTarget(create("<select></select>"))).toBe(true);
    expect(isEditableTarget(create('<div contenteditable="true"></div>'))).toBe(
      true,
    );
  });

  it("does not treat buttons, links, or plain elements as editable", () => {
    expect(isEditableTarget(create("<button></button>"))).toBe(false);
    expect(isEditableTarget(create('<a href="/">x</a>'))).toBe(false);
    expect(isEditableTarget(create("<div></div>"))).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
