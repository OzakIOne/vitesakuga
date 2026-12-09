import { Portal } from "@ark-ui/react";
import { Link } from "@tanstack/react-router";
import { memo, useState } from "react";
import {
  LuEllipsisVertical,
  LuFlag,
  LuListPlus,
  LuShare2,
  LuThumbsDown,
  LuThumbsUp,
} from "react-icons/lu";
import { PlaylistAddModal } from "src/components/playlists/PlaylistAddModal";
import { ReportDialog } from "src/components/reports/ReportDialog";
import { IconButton } from "src/components/ui/button";
import { Box, HStack, VStack } from "src/components/ui/layout";
import { Image } from "src/components/ui/media";
import { Menu } from "src/components/ui/overlay";
import { toaster } from "src/components/ui/toaster";
import { Heading, Text } from "src/components/ui/typography";
import { assetUrl } from "src/lib/assets/url";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import type { PostWithVotes } from "src/lib/db/schema";
import { formatEpisodeInfo } from "src/lib/posts/episode-info";
import type { PostsSearchParams } from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import { formatDateUtc } from "src/utils/date-format";

const cardWrapperClass = css.class({
  position: "relative",
});

const cardLinkClass = css.class({
  display: "flex",
  height: "full",
  flexDirection: "column",
  gap: 2,
  borderRadius: "lg",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
  },
});

const thumbnailBoxClass = css.class({
  backgroundColor: "$tone-100",
  _dark: {
    backgroundColor: "$tone-900",
  },
});

const tabularNumsClass = css.class({
  fontVariantNumeric: "tabular-nums",
});

const voteIconClass = css.class({
  marginRight: 1,
  display: "inline",
});

const cardMenuContainerClass = css.class({
  position: "absolute",
  top: 2,
  right: 2,
});

type PostListProps = {
  post: PostWithVotes;
  searchParams?: PostsSearchParams;
};

function PostCardMenu({ post }: { post: PostWithVotes }) {
  const { actorId, can, hasMutationActor } = useCapabilities();
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);

  const handleShare = () => {
    const url = `${window.location.origin}/posts/${post.id}`;
    void navigator.clipboard
      .writeText(url)
      .then(() => {
        toaster.create({
          description: url,
          duration: 2000,
          title: "Link copied",
          type: "success",
        });
      })
      .catch(() => {
        toaster.create({
          description: "Could not copy the link.",
          duration: 2000,
          title: "Copy failed",
          type: "error",
        });
      });
  };

  return (
    <>
      <Menu.Root>
        <Menu.Trigger asChild>
          <IconButton aria-label={`Post actions for ${post.title}`} size="xs">
            <LuEllipsisVertical />
          </IconButton>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content>
              <Menu.Item onClick={handleShare} value="share">
                <LuShare2 />
                Share
              </Menu.Item>
              {can("playlists:edit-own") && actorId !== null && (
                <Menu.Item
                  onClick={() => {
                    setShowPlaylistModal(true);
                  }}
                  value="playlist"
                >
                  <LuListPlus />
                  Add to playlist
                </Menu.Item>
              )}
              {hasMutationActor && (
                <Menu.Item
                  onClick={() => {
                    setShowReportDialog(true);
                  }}
                  value="report"
                >
                  <LuFlag />
                  Report
                </Menu.Item>
              )}
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
      {showPlaylistModal && actorId !== null && can("playlists:edit-own") && (
        <PlaylistAddModal
          onCancel={() => {
            setShowPlaylistModal(false);
          }}
          postId={post.id}
          userId={actorId}
        />
      )}
      {showReportDialog && hasMutationActor && (
        <ReportDialog
          onCancel={() => {
            setShowReportDialog(false);
          }}
          postId={post.id}
        />
      )}
    </>
  );
}

function PostCardComponent({ post, searchParams }: PostListProps) {
  const episodeInfo = formatEpisodeInfo(post);
  return (
    <Box className={cardWrapperClass} h="full">
      <Link
        aria-label={post.title}
        className={cx("group", cardLinkClass)}
        params={{ postId: String(post.id) }}
        to="/posts/$postId"
        {...(searchParams ? { search: searchParams } : {})}
      >
        <Box
          _groupHover={{
            filter: "brightness(0.75)",
          }}
          aspectRatio="16 / 9"
          borderRadius="lg"
          className={thumbnailBoxClass}
          overflow="hidden"
          transitionDuration="200ms"
          transitionProperty="filter"
          w="full"
        >
          <Image
            alt=""
            h="full"
            objectFit="contain"
            src={assetUrl(post.thumbnailKey)}
            w="full"
          />
        </Box>

        <VStack align="start" gap={1} px={1} w="full">
          <Heading
            _groupHover={{
              color: "gray.600",
            }}
            as="h3"
            lineClamp={2}
            size="sm"
            transitionProperty="colors"
          >
            {post.title}
          </Heading>
          <VStack align="start" gap={1} minW={0}>
            <Text color="gray.600" fontSize="xs" lineClamp={1}>
              {post.description}
            </Text>
            {episodeInfo && (
              <Text color="blue.500" fontSize="xs" lineClamp={1}>
                {episodeInfo}
              </Text>
            )}
            <Text color="gray.500" fontSize="xs">
              {formatDateUtc(post.createdAt)}
            </Text>
            <HStack gap={3}>
              <Text className={tabularNumsClass} color="gray.500" fontSize="xs">
                <LuThumbsUp aria-hidden className={voteIconClass} />
                {post.likes}
              </Text>
              <Text className={tabularNumsClass} color="gray.500" fontSize="xs">
                <LuThumbsDown aria-hidden className={voteIconClass} />
                {post.dislikes}
              </Text>
            </HStack>
          </VStack>
        </VStack>
      </Link>
      <div className={cardMenuContainerClass}>
        <PostCardMenu post={post} />
      </div>
    </Box>
  );
}

export const PostCard = memo(PostCardComponent);
