import type { Renderer } from "@effect/ui";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { HomeSearchRequest } from "src/features/effect-ui/home";
import { PopularTagsLayer } from "src/features/effect-ui/home-data-layer";
import { HomeHost } from "src/features/effect-ui/home-host";
import { navigationForHomeSearch } from "src/features/effect-ui/home-navigation";
import { renderHomeWidget } from "src/features/effect-ui/home-render.fn";
import { seo } from "src/utils/seo";

const Home = () => {
  const navigate = useNavigate();
  const rendered = Route.useLoaderData();
  const ssr = useMemo(
    () => ({
      html: rendered.html,
      // SAFETY: serializeState emits JSON that JSON.parse turns back into the
      // Renderer.State the same build produced for hydration.
      state: JSON.parse(rendered.stateJson) as Renderer.State,
    }),
    [rendered],
  );

  const onSearch = (search: HomeSearchRequest) => {
    void navigate(navigationForHomeSearch(search));
  };

  const onTag = (name: string) => {
    void navigate({ params: { tag: name }, to: "/posts/tags/$tag" });
  };

  return (
    <HomeHost
      dataLayer={PopularTagsLayer}
      onSearch={onSearch}
      onTag={onTag}
      ssr={ssr}
    />
  );
};

export const Route = createFileRoute("/")({
  component: Home,
  loader: () => renderHomeWidget(),
  head: () => ({
    meta: seo({
      description: "Browse and share animation references on ViteSakuga.",
      image: "/android-chrome-512x512.png",
      title: "ViteSakuga — Animation reference archive",
    }),
  }),
});
