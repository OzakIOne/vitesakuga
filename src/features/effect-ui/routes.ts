import { Route } from "@effect/ui";

export const AppRoute = Route.union({
  Home: Route.make("/"),
});

export type AppRoute = typeof AppRoute.Type;

export const HomeRoute = AppRoute.subset(["Home"]);

export type HomeRoute = typeof HomeRoute.Type;
