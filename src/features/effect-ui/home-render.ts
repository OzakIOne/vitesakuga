import { Router } from "@effect/ui";
import { HtmlServer } from "@effect/ui/html";
import { Effect } from "effect";
import { HomePage } from "src/features/effect-ui/home";
import { PopularTagsLayer } from "src/features/effect-ui/home-data-layer";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

export const renderHome = async () => {
  const rendered = await Effect.runPromise(
    HtmlServer.renderToHtml(
      HomePage,
      { route: HomeRoute.Home() },
      { budget: "2 seconds" },
    ).pipe(
      Effect.provide([
        PopularTagsLayer,
        Router.static({ routes: AppRoute, url: "/" }),
      ]),
    ),
  );

  return {
    html: rendered.html,
    stateJson: HtmlServer.serializeState(rendered.state),
  };
};
