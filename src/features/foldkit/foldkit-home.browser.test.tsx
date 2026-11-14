import "src/styles/app.css";
import { StrictMode } from "react";
import { FoldkitHomeHost } from "src/features/foldkit/foldkit-home-host";
import type {
  HomeNavigationIntent,
  PopularTag,
} from "src/features/foldkit/foldkit-home-program";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";

const popularTags: ReadonlyArray<PopularTag> = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
];

const renderHome = async (
  onNavigation: (intent: HomeNavigationIntent) => void,
) =>
  render(
    <StrictMode>
      <FoldkitHomeHost onNavigation={onNavigation} popularTags={popularTags} />
    </StrictMode>,
  );

const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

describe("Foldkit home host", () => {
  it("debounces long and cleared queries while ignoring stale drafts", async () => {
    const navigationRequests: Array<HomeNavigationIntent> = [];
    let latestInputAt = 0;
    let currentQueryDelay = 0;
    await renderHome((intent) => {
      navigationRequests.push(intent);
      if (intent._tag === "Search" && intent.query === "Current query") {
        currentQueryDelay = performance.now() - latestInputAt;
      }
    });

    const searchbox = page.getByRole("searchbox", { name: "Search posts" });

    await expect.element(searchbox).toBeVisible();
    expect(searchbox.element().getBoundingClientRect().width).toBeGreaterThan(
      100,
    );
    await searchbox.fill("ab");
    expect(navigationRequests).toEqual([]);

    await searchbox.fill("Old query");
    latestInputAt = performance.now();
    await searchbox.fill("Current query");
    await wait(350);
    expect(navigationRequests).toEqual([]);
    await expect
      .poll(() => navigationRequests.length, { timeout: 1_000 })
      .toBe(1);
    expect(currentQueryDelay).toBeGreaterThanOrEqual(450);
    expect(navigationRequests).toEqual([
      { _tag: "Search", query: "Current query", replace: true },
    ]);

    await searchbox.fill("Cleared later");
    await searchbox.fill("");
    await expect
      .poll(() => navigationRequests.length, { timeout: 1_000 })
      .toBe(2);
    expect(navigationRequests).toEqual([
      { _tag: "Search", query: "Current query", replace: true },
      { _tag: "Search", query: "", replace: true },
    ]);
  });

  it("submits immediately and ignores its pending debounce", async () => {
    const navigationRequests: Array<HomeNavigationIntent> = [];
    await renderHome((intent) => navigationRequests.push(intent));

    await page
      .getByRole("searchbox", { name: "Search posts" })
      .fill("One Piece");
    await page.getByRole("button", { name: "Search" }).click();
    await expect
      .poll(() => navigationRequests.length, { timeout: 500 })
      .toBe(1);

    await wait(550);
    expect(navigationRequests).toEqual([
      { _tag: "Search", query: "One Piece", replace: false },
    ]);
  });

  it("submits immediately with Enter and cancels pending debounce", async () => {
    const navigationRequests: Array<HomeNavigationIntent> = [];
    await renderHome((intent) => navigationRequests.push(intent));

    const searchbox = page.getByRole("searchbox", { name: "Search posts" });
    await searchbox.fill("One Piece");
    await searchbox.click();
    await userEvent.keyboard("{Enter}");
    await expect
      .poll(() => navigationRequests.length, { timeout: 500 })
      .toBe(1);

    await wait(550);
    expect(navigationRequests).toEqual([
      { _tag: "Search", query: "One Piece", replace: false },
    ]);
  });

  it("renders popular tags as links", async () => {
    await renderHome(() => {});
    await expect
      .element(page.getByRole("link", { name: "action (8)" }))
      .toHaveAttribute("href", "/posts/tags/action");
    await expect
      .element(page.getByRole("link", { name: "one piece (5)" }))
      .toHaveAttribute("href", "/posts/tags/one%20piece");
  });

  it("cancels pending search when the host unmounts", async () => {
    const navigationRequests: Array<HomeNavigationIntent> = [];
    const { unmount } = await renderHome((intent) =>
      navigationRequests.push(intent),
    );

    await page
      .getByRole("searchbox", { name: "Search posts" })
      .fill("One Piece");
    unmount();

    await wait(600);
    expect(navigationRequests).toEqual([]);
  });
});
