import { Router } from "@effect/ui";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useNavigate,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import { HomeHost } from "src/features/effect-ui/home-host";
import type {
  HomeSavedSearchRequest,
  HomeSearchRequest,
} from "src/features/effect-ui/home-messages";
import {
  navigationForHomeSearch,
  navigationForSavedSearch,
  navigationForTagFilter,
} from "src/features/effect-ui/home-navigation";
import { searchPostsBaseSchema } from "src/lib/posts/posts.schema";
import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";

const popularTags = [{ id: 1, name: "action", postCount: 8 }];
const dataLayer = demoDataLayer({
  popularTags,
  session: { actorId: null, hasMutationActor: false },
});

const HomeRoutePage = () => {
  const navigate = useNavigate();
  const onSearch = (search: HomeSearchRequest) => {
    void navigate(navigationForHomeSearch(search));
  };

  const onTag = (name: string) => {
    void navigate({ params: { tag: name }, to: "/posts/tags/$tag" });
  };

  const onSavedSearch = (search: HomeSavedSearchRequest) => {
    void navigate(navigationForSavedSearch(search));
  };

  const onTagFilter = (filter: {
    readonly q: string;
    readonly tags: ReadonlyArray<string>;
  }) => {
    void navigate(navigationForTagFilter(filter));
  };

  return (
    <HomeHost
      dataLayer={dataLayer}
      history={Router.memoryHistory("/")}
      onSavedSearch={onSavedSearch}
      onSearch={onSearch}
      onTag={onTag}
      onTagFilter={onTagFilter}
    />
  );
};

const PostsRoutePage = () => <h1>Posts route</h1>;
const PopularTagRoutePage = () => <h1>Popular tag route</h1>;

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const homeRoute = createRoute({
  component: HomeRoutePage,
  getParentRoute: () => rootRoute,
  path: "/",
});

const postsRoute = createRoute({
  component: PostsRoutePage,
  getParentRoute: () => rootRoute,
  path: "/posts",
  validateSearch: Schema.toStandardSchemaV1(searchPostsBaseSchema),
});

const popularTagRoute = createRoute({
  component: PopularTagRoutePage,
  getParentRoute: () => rootRoute,
  path: "/posts/tags/$tag",
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  postsRoute,
  popularTagRoute,
]);

const createHomeRouter = () =>
  createRouter({
    history: createMemoryHistory({
      initialEntries: ["/posts/tags/action", "/"],
    }),
    routeTree,
  });

it("sends Effect UI search and tag actions to the existing route destinations", async () => {
  const router = createHomeRouter();
  await render(<RouterProvider router={router} />);

  await page.getByRole("searchbox", { name: "Search posts" }).fill("One Piece");
  await expect
    .poll(() => router.state.location.pathname, { timeout: 2_000 })
    .toBe("/posts");

  expect(router.state.location.search).toMatchObject({
    dateRange: "all",
    q: "One Piece",
    sortBy: "newest",
    tags: [],
  });

  router.history.back();
  await expect
    .poll(() => router.state.location.pathname, { timeout: 1_000 })
    .toBe("/posts/tags/action");

  await router.navigate({ to: "/" });
  await page.getByRole("searchbox", { name: "Search posts" }).fill("One Piece");
  await page.getByRole("button", { name: "Search" }).click();
  await expect
    .poll(() => router.state.location.pathname, { timeout: 1_000 })
    .toBe("/posts");

  router.history.back();
  await expect
    .poll(() => router.state.location.pathname, { timeout: 1_000 })
    .toBe("/");

  const tagLink = page.getByRole("link", { name: "action (8)" });
  await expect.element(tagLink).toHaveAttribute("href", "/posts/tags/action");

  await tagLink.click();
  await expect
    .poll(() => router.state.location.pathname, { timeout: 1_000 })
    .toBe("/posts/tags/action");
});
