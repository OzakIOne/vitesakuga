import "src/styles/app.css";
import { StrictMode } from "react";
import type {
  HomeSearchRequest,
  PopularTag,
} from "src/features/effect-ui/home";
import { HomeHost } from "src/features/effect-ui/home-host";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";

const popularTags: ReadonlyArray<PopularTag> = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
];

const renderHome = async (onSearch: (search: HomeSearchRequest) => void) =>
  render(
    <StrictMode>
      <HomeHost onSearch={onSearch} popularTags={popularTags} />
    </StrictMode>,
  );

const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

describe("Effect UI home host", () => {
  it("debounces long and cleared queries while ignoring stale drafts", async () => {
    const searchRequests: Array<HomeSearchRequest> = [];
    let latestInputAt = 0;
    let currentQueryDelay = 0;
    await renderHome((search) => {
      searchRequests.push(search);
      if (search.query === "Current query") {
        currentQueryDelay = performance.now() - latestInputAt;
      }
    });

    const searchbox = page.getByRole("searchbox", { name: "Search posts" });

    await expect.element(searchbox).toBeVisible();
    expect(searchbox.element().getBoundingClientRect().width).toBeGreaterThan(
      100,
    );
    await searchbox.fill("ab");
    expect(searchRequests).toEqual([]);

    await searchbox.fill("Old query");
    latestInputAt = performance.now();
    await searchbox.fill("Current query");
    await wait(350);
    expect(searchRequests).toEqual([]);
    await expect.poll(() => searchRequests.length, { timeout: 1_000 }).toBe(1);
    expect(currentQueryDelay).toBeGreaterThanOrEqual(450);
    expect(searchRequests).toEqual([{ query: "Current query", replace: true }]);

    await searchbox.fill("Cleared later");
    await searchbox.fill("");
    await expect.poll(() => searchRequests.length, { timeout: 1_000 }).toBe(2);
    expect(searchRequests).toEqual([
      { query: "Current query", replace: true },
      { query: "", replace: true },
    ]);
  });

  it("submits immediately and ignores its pending debounce", async () => {
    const searchRequests: Array<HomeSearchRequest> = [];
    await renderHome((search) => searchRequests.push(search));

    await page
      .getByRole("searchbox", { name: "Search posts" })
      .fill("One Piece");
    await page.getByRole("button", { name: "Search" }).click();
    await expect.poll(() => searchRequests.length, { timeout: 500 }).toBe(1);

    await wait(550);
    expect(searchRequests).toEqual([{ query: "One Piece", replace: false }]);
  });

  it("submits immediately with Enter and cancels pending debounce", async () => {
    const searchRequests: Array<HomeSearchRequest> = [];
    await renderHome((search) => searchRequests.push(search));

    const searchbox = page.getByRole("searchbox", { name: "Search posts" });
    await searchbox.fill("One Piece");
    await searchbox.click();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => searchRequests.length, { timeout: 500 }).toBe(1);

    await wait(550);
    expect(searchRequests).toEqual([{ query: "One Piece", replace: false }]);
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

  it("updates popular tags when the initial data returns", async () => {
    const updatedTags = [{ id: 3, name: "updated", postCount: 2 }];
    const onSearch = () => {};
    const { rerender } = await render(
      <StrictMode>
        <HomeHost onSearch={onSearch} popularTags={popularTags} />
      </StrictMode>,
    );

    await expect
      .element(page.getByRole("link", { name: "action (8)" }))
      .toBeVisible();
    await rerender(
      <StrictMode>
        <HomeHost onSearch={onSearch} popularTags={updatedTags} />
      </StrictMode>,
    );
    await expect
      .element(page.getByRole("link", { name: "updated (2)" }))
      .toBeVisible();
    await rerender(
      <StrictMode>
        <HomeHost onSearch={onSearch} popularTags={popularTags} />
      </StrictMode>,
    );
    await expect
      .element(page.getByRole("link", { name: "action (8)" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("link", { name: "updated (2)" }))
      .not.toBeInTheDocument();
  });

  it("cancels pending search when the host unmounts", async () => {
    const searchRequests: Array<HomeSearchRequest> = [];
    const { unmount } = await renderHome((search) =>
      searchRequests.push(search),
    );

    await page
      .getByRole("searchbox", { name: "Search posts" })
      .fill("One Piece");
    unmount();

    await wait(600);
    expect(searchRequests).toEqual([]);
  });
});
