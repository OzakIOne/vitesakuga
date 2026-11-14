import { ClientOnly } from "@ark-ui/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SearchBox } from "src/components/search/SearchBox";
import { PopularTagsSection } from "src/components/tags/PopularTagsSection";
import { Box, Flex } from "src/components/ui/layout";
import { Heading } from "src/components/ui/typography";
import { FoldkitHomeHost } from "src/features/foldkit/foldkit-home-host";
import { navigationForHomeIntent } from "src/features/foldkit/foldkit-home-navigation";
import type { HomeNavigationIntent } from "src/features/foldkit/foldkit-home-program";
import { tagsQueryGetPopularTags } from "src/lib/tags/tags.query-options";
import { seo } from "src/utils/seo";

const Home = () => {
  const popularTags = useSuspenseQuery(tagsQueryGetPopularTags());
  const navigate = useNavigate();

  const onNavigation = (intent: HomeNavigationIntent) => {
    void navigate(navigationForHomeIntent(intent));
  };

  return (
    <ClientOnly
      fallback={
        <Flex
          align="center"
          direction="column"
          justify="start"
          minH="calc(100vh - 4rem)"
          p={4}
          pt={{ base: 16, md: 24 }}
        >
          <Heading as="h1" mb={6} size="3xl">
            Find the moment you remember.
          </Heading>
          <SearchBox placeholder="One piece..." showTitle={false} />
          <Box maxW="md" mt={4} w="full">
            <PopularTagsSection tags={popularTags.data} />
          </Box>
        </Flex>
      }
    >
      <FoldkitHomeHost
        onNavigation={onNavigation}
        popularTags={popularTags.data}
      />
    </ClientOnly>
  );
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
