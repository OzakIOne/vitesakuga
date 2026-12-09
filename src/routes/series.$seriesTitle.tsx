import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { SeriesHub } from "src/components/posts/SeriesHub";
import { Box } from "src/components/ui/layout";
import { seriesHubQuery } from "src/lib/posts/posts.query-options";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const seriesContainerClass = css.class({
  marginInline: "auto",
  maxWidth: "1600px",
});

export const Route = createFileRoute("/series/$seriesTitle")({
  component: SeriesHubRoute,
  head: ({ params }) => ({
    meta: seo({
      description: `Browse posts from the ${params.seriesTitle} series on ViteSakuga.`,
      title: `${params.seriesTitle} · ViteSakuga`,
    }),
  }),
});

function SeriesHubRoute() {
  const { seriesTitle } = Route.useParams();
  const { data } = useSuspenseQuery(seriesHubQuery(seriesTitle));

  return (
    <Box className={seriesContainerClass} p={4} w="full">
      <SeriesHub data={data} />
    </Box>
  );
}
