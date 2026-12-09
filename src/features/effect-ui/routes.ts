import { Route } from "@effect/ui";
import { Schema } from "effect";

export const AppRoute = Route.union({
  Home: Route.make("/", {
    search: {
      q: Schema.optional(Schema.String),
    },
  }),
});

export type AppRoute = typeof AppRoute.Type;

export const HomeRoute = AppRoute.subset(["Home"]);

export type HomeRoute = typeof HomeRoute.Type;
