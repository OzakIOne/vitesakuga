import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { HomeSearchRequest } from "src/features/effect-ui/home";
import { PopularTagsLayer } from "src/features/effect-ui/home-data-layer";
import { HomeHost } from "src/features/effect-ui/home-host";
import { navigationForHomeSearch } from "src/features/effect-ui/home-navigation";
import { seo } from "src/utils/seo";

const Home = () => {
  const navigate = useNavigate();

  const onSearch = (search: HomeSearchRequest) => {
    void navigate(navigationForHomeSearch(search));
  };

  return <HomeHost dataLayer={PopularTagsLayer} onSearch={onSearch} />;
};

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: seo({
      description: "Browse and share animation references on ViteSakuga.",
      image: "/android-chrome-512x512.png",
      title: "ViteSakuga — Animation reference archive",
    }),
  }),
});
