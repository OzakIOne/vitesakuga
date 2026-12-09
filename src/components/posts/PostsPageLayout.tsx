import type { RegisteredRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Badge } from "src/components/ui/feedback";
import { Box, Grid, GridItem, VStack, Wrap } from "src/components/ui/layout";
import { Collapsible, useCollapsibleContext } from "src/components/ui/overlay";
import { Heading, Text } from "src/components/ui/typography";
import type {
  DiscoveryView,
  PostsSearchParams,
  VideoMetadata,
} from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";

import { SearchBox } from "../search/SearchBox";
import { PopularTagsSection } from "../tags/PopularTagsSection";
import type { PopularTag } from "../tags/PopularTagsSection";
import { VideoMetadataList } from "../videos/VideoMetadataList";
import { DiscoverySummary } from "./DiscoverySummary";
import { DiscoveryViewSelector } from "./DiscoveryViewSelector";
import { PostFilters } from "./PostFilters";

const pageWrapperClass = css.class({
  padding: 3,
  lg: {
    padding: 4,
  },
});

const layoutGridClass = css.class({
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  gap: 3,
  lg: {
    gridTemplateColumns: "1fr 3fr",
    gap: 6,
  },
});

const sidebarStackClass = css.class({
  lg: {
    gap: 4,
  },
});

const mobileOnlyCardClass = css.class({
  lg: {
    display: "none",
  },
});

const collapsibleTriggerClass = css.class({
  display: "flex",
  width: "full",
  cursor: "pointer",
  alignItems: "center",
  justifyContent: "space-between",
});

const activeBadgeClass = css.class({
  marginInlineStart: 2,
});

const collapsibleContentClass = css.class({
  lg: {
    marginTop: 0,
    display: "block",
  },
});

type RegisteredRoutes =
  RegisteredRouter["routesByPath"][keyof RegisteredRouter["routesByPath"]]["fullPath"];

const EMPTY_SELECTED_TAGS: readonly string[] = [];

export type PostsPageLayoutProps = {
  searchQuery?: string | undefined;
  selectedTags?: readonly string[] | undefined;
  seriesTitle?: string | undefined;
  popularTags: PopularTag[];
  sortBy: PostsSearchParams["sortBy"];
  dateRange: PostsSearchParams["dateRange"];
  discoveryView: DiscoveryView;
  showDiscoveryViews?: boolean;
  children: ReactNode;
  fromRoute: RegisteredRoutes;
  videoMetadata?: VideoMetadata | undefined;
};

function CollapseArrow() {
  const ctx = useCollapsibleContext();
  return (
    <Text
      as="span"
      display="inline-block"
      mr={1}
      transform={ctx.open ? "rotate(90deg)" : "rotate(0deg)"}
      transition="transform 0.2s"
    >
      ▶
    </Text>
  );
}

export function PostsPageLayout({
  searchQuery,
  selectedTags = EMPTY_SELECTED_TAGS,
  seriesTitle,
  popularTags,
  sortBy,
  dateRange,
  discoveryView,
  children,
  fromRoute,
  showDiscoveryViews = true,
  videoMetadata,
}: PostsPageLayoutProps) {
  const isPostDetail = fromRoute === "/posts/$postId";

  const sidebarCards = (
    <>
      {selectedTags.length > 0 && (
        <Box border="1px" borderRadius="md" p={4} shadow="md">
          <Heading mb={3} size="sm">
            Active Filters
          </Heading>
          <Wrap gap={2}>
            {selectedTags.map((tag) => (
              <Badge colorScheme="blue" key={tag}>
                {tag}
              </Badge>
            ))}
          </Wrap>
        </Box>
      )}

      {popularTags.length > 0 && (
        <Box border="1px" borderRadius="md" p={4} shadow="md">
          <PopularTagsSection tags={popularTags} />
        </Box>
      )}

      {!isPostDetail && showDiscoveryViews && (
        <Box border="1px" borderRadius="md" p={4} shadow="md">
          <DiscoveryViewSelector fromRoute={fromRoute} view={discoveryView} />
        </Box>
      )}

      {!isPostDetail && (
        <Box border="1px" borderRadius="md" p={4} shadow="md">
          <Heading mb={3} size="sm">
            Filters
          </Heading>
          <PostFilters
            dateRange={dateRange}
            discoveryView={discoveryView}
            fromRoute={fromRoute}
            sortBy={sortBy}
          />
        </Box>
      )}
    </>
  );

  const hasCollapsibleSidebarCards =
    selectedTags.length > 0 || popularTags.length > 0 || !isPostDetail;

  return (
    <Box className={pageWrapperClass} w="full">
      <Grid className={layoutGridClass} w="full">
        <GridItem>
          <VStack align="stretch" className={sidebarStackClass} gap={3}>
            <Box border="1px" borderRadius="md" p={4} shadow="md">
              <SearchBox
                appliedTags={selectedTags}
                appliedQuery={searchQuery}
                dateRange={dateRange}
                sortBy={sortBy}
              />
              {seriesTitle && (
                <Text color="blue.600" fontSize="sm" mt={3}>
                  Series filter: {seriesTitle}
                </Text>
              )}
            </Box>

            {hasCollapsibleSidebarCards && (
              <Collapsible.Root defaultOpen={false}>
                <Box
                  border="1px"
                  borderRadius="md"
                  className={mobileOnlyCardClass}
                  p={3}
                  shadow="md"
                >
                  <Collapsible.Trigger className={collapsibleTriggerClass}>
                    <Text fontSize="sm" fontWeight="bold">
                      Filters & Popular Tags
                      {selectedTags.length > 0 && (
                        <Badge
                          className={activeBadgeClass}
                          colorScheme="blue"
                          size="xs"
                        >
                          {selectedTags.length} active
                        </Badge>
                      )}
                    </Text>
                    <CollapseArrow />
                  </Collapsible.Trigger>
                </Box>
                <Collapsible.Content className={collapsibleContentClass}>
                  <VStack align="stretch" className={sidebarStackClass} gap={3}>
                    {sidebarCards}
                  </VStack>
                </Collapsible.Content>
              </Collapsible.Root>
            )}

            {videoMetadata && (
              <Collapsible.Root defaultOpen={false}>
                <Box border="1px" borderRadius="md" p={4} shadow="md">
                  <Heading mb={3} size="sm">
                    <Collapsible.Trigger cursor="pointer">
                      <CollapseArrow />
                      Video Metadata
                    </Collapsible.Trigger>
                  </Heading>
                  <Collapsible.Content>
                    <VideoMetadataList metadata={videoMetadata} />
                  </Collapsible.Content>
                </Box>
              </Collapsible.Root>
            )}
          </VStack>
        </GridItem>

        <GridItem>
          <VStack align="stretch" gap={4}>
            <DiscoverySummary view={discoveryView} />
            {children}
          </VStack>
        </GridItem>
      </Grid>
    </Box>
  );
}
