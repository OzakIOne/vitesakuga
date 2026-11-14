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
import { FoldkitHomeHost } from "src/features/foldkit/foldkit-home-host";
import { navigationForHomeIntent } from "src/features/foldkit/foldkit-home-navigation";
import type { HomeNavigationIntent } from "src/features/foldkit/foldkit-home-program";
import { searchPostsBaseSchema } from "src/lib/posts/posts.schema";
import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";

const popularTags = [{ id: 1, name: "action", postCount: 8 }];

const HomeRoutePage = () => {
  const navigate = useNavigate();
  const onNavigation = (intent: HomeNavigationIntent) => {
    void navigate(navigationForHomeIntent(intent));
  };

  return (
    <FoldkitHomeHost onNavigation={onNavigation} popularTags={popularTags} />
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

it("sends Foldkit search and tag actions to the existing route destinations", async () => {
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

  await expect
    .element(page.getByRole("button", { name: "action (8)" }))
    .toBeVisible();
  await page.getByRole("button", { name: "action (8)" }).click();

  await expect
    .poll(() => router.state.location.pathname, { timeout: 1_000 })
    .toBe("/posts/tags/action");
  expect(router.state.matches.at(-1)?.routeId).toBe("/posts/tags/$tag");
});
