import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";

import { MarkdownContent } from "./MarkdownContent";

const TABLE = ["| Field | Value |", "| --- | --- |", "| Title | Sakuga |"].join(
  "\n",
);

test("renders tables inside a keyboard-reachable named scroll region", async () => {
  await render(<MarkdownContent>{TABLE}</MarkdownContent>);

  const region = page.getByRole("region", { name: "Table" });
  await expect.element(region).toHaveAttribute("tabindex", "0");

  const table = page.getByRole("table");
  await expect.element(table).toBeVisible();

  expect(getComputedStyle(table.element()).display).toBe("table");
  expect(table.element().querySelectorAll("thead th")).toHaveLength(2);
  expect(table.element().querySelectorAll("tbody td")).toHaveLength(2);
});
