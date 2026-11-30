import "src/styles/app.css";
import { Router } from "@effect/ui";
import { StrictMode } from "react";
import type { PopularTag } from "src/features/effect-ui/home-data";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import { HomeHost } from "src/features/effect-ui/home-host";
import type {
  HomeSavedSearchRequest,
  HomeSearchRequest,
} from "src/features/effect-ui/home-messages";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";

const popularTags: ReadonlyArray<PopularTag> = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
];

const dataLayerFor = (tags: ReadonlyArray<PopularTag>) =>
  demoDataLayer({
    popularTags: tags,
    session: { actorId: null, hasMutationActor: false },
  });

const renderHome = async (
  onSearch: (search: HomeSearchRequest) => void,
  onTag: (name: string) => void = () => {},
) =>
  render(
    <StrictMode>
      <HomeHost
        dataLayer={dataLayerFor(popularTags)}
        history={Router.memoryHistory("/")}
        onSavedSearch={() => {}}
        onSearch={onSearch}
        onTag={onTag}
        onTagFilter={() => {}}
      />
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

  it("renders popular tags as client-navigable links", async () => {
    const tags: Array<string> = [];
    await renderHome(
      () => {},
      (name) => tags.push(name),
    );
    const action = page.getByRole("link", { name: "action (8)" });
    await expect.element(action).toHaveAttribute("href", "/posts/tags/action");
    await expect
      .element(page.getByRole("link", { name: "one piece (5)" }))
      .toHaveAttribute("href", "/posts/tags/one%20piece");

    await action.click();
    expect(tags).toEqual(["action"]);
  });

  it("shows a login link for an anonymous session", async () => {
    await renderHome(() => {});
    await expect
      .element(page.getByRole("link", { name: "Log in to save" }))
      .toHaveAttribute("href", "/login");
  });

  it("applies a saved search from the dialog", async () => {
    const savedSearches: Array<HomeSavedSearchRequest> = [];
    await render(
      <StrictMode>
        <HomeHost
          dataLayer={demoDataLayer({
            popularTags,
            savedSearches: [
              {
                created_at: "2026-01-01T00:00:00.000Z",
                date_range: "week",
                id: 7,
                name: "Weekly action",
                q: "action",
                sort_by: "oldest",
                tags: ["sakuga"],
              },
            ],
            session: { actorId: "demo", hasMutationActor: true },
          })}
          history={Router.memoryHistory("/")}
          onSavedSearch={(search) => savedSearches.push(search)}
          onSearch={() => {}}
          onTag={() => {}}
          onTagFilter={() => {}}
        />
      </StrictMode>,
    );

    await page.getByRole("button", { name: "Saved searches" }).click();
    await page.getByRole("button", { name: "Weekly action" }).click();

    expect(savedSearches).toEqual([
      {
        dateRange: "week",
        q: "action",
        sortBy: "oldest",
        tags: ["sakuga"],
      },
    ]);
  });

  it("saves a search through the dialog", async () => {
    await render(
      <StrictMode>
        <HomeHost
          dataLayer={demoDataLayer({
            popularTags,
            savedSearches: [],
            session: { actorId: "demo", hasMutationActor: true },
          })}
          history={Router.memoryHistory("/")}
          onSavedSearch={() => {}}
          onSearch={() => {}}
          onTag={() => {}}
          onTagFilter={() => {}}
        />
      </StrictMode>,
    );

    await page.getByRole("button", { name: "Save search" }).click();
    await page
      .getByRole("textbox", { name: "Saved search name" })
      .fill("My search");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect
      .element(page.getByRole("button", { name: "Save search" }))
      .toBeVisible();
  });

  it("filters by a tag picked in the combobox", async () => {
    const filters: Array<{ q: string; tags: ReadonlyArray<string> }> = [];
    await render(
      <StrictMode>
        <HomeHost
          dataLayer={demoDataLayer({
            popularTags,
            savedSearches: [],
            session: { actorId: "demo", hasMutationActor: true },
          })}
          history={Router.memoryHistory("/")}
          onSavedSearch={() => {}}
          onSearch={() => {}}
          onTag={() => {}}
          onTagFilter={(filter) => filters.push(filter)}
        />
      </StrictMode>,
    );

    await page.getByRole("combobox", { name: "Filter by tags" }).click();
    await page.getByRole("option", { name: "one piece" }).click();

    expect(filters).toEqual([{ q: "", tags: ["one piece"] }]);
  });

  it("seeds the search field from the URL", async () => {
    await render(
      <StrictMode>
        <HomeHost
          dataLayer={dataLayerFor(popularTags)}
          history={Router.memoryHistory("/?q=One%20Piece")}
          onSavedSearch={() => {}}
          onSearch={() => {}}
          onTag={() => {}}
          onTagFilter={() => {}}
        />
      </StrictMode>,
    );

    const searchbox = page.getByRole("searchbox", { name: "Search posts" });
    await expect.element(searchbox).toBeVisible();
    const element = searchbox.element();
    if (!(element instanceof HTMLInputElement)) {
      throw new Error("the search box is not an input");
    }
    expect(element.value).toBe("One Piece");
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
