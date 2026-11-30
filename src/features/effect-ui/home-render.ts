import { Router } from "@effect/ui";
import { HtmlServer } from "@effect/ui/html";
import { Option } from "effect";
import { Effect } from "effect";
import { HomePage } from "src/features/effect-ui/home";
import { HomeDataLayer } from "src/features/effect-ui/home-data-layer";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

export const renderHome = async (url: string) => {
  const route = Option.getOrElse(HomeRoute.parse(url), () => HomeRoute.Home());
  const rendered = await Effect.runPromise(
    HtmlServer.renderToHtml(HomePage, { route }, { budget: "2 seconds" }).pipe(
      Effect.provide([HomeDataLayer, Router.static({ routes: AppRoute, url })]),
    ),
  );

  return {
    html: rendered.html,
    stateJson: HtmlServer.serializeState(rendered.state),
  };
};
