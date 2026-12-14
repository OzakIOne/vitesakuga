/** @jsxImportSource @sigil/jsx */
import type { Schema } from "effect";
import { For, Show } from "sigil/render";
import { Link } from "sigil/router";
import {
  postDetailRoute,
  postsTagRoute,
  seriesRoute,
} from "src/app/route-defs";
import type { PostWithVotesSchema } from "src/lib/api/posts";
import type { TagItemSchema } from "src/lib/api/tags";
import { assetUrl } from "src/lib/assets/url";
import { formatEpisodeInfo } from "src/lib/posts/episode-info";
import { css } from "src/styles/css";
import { Badge } from "src/ui/feedback";
import {
  IconBookmarkPlus,
  IconEllipsisVertical,
  IconFilm,
  IconFlag,
  IconImage,
  IconMessageSquare,
  IconShare2,
  IconThumbsDown,
  IconThumbsUp,
} from "src/ui/icons";
import { formatDateUtc } from "src/utils/date-format";

export type PostCardItem = Schema.Schema.Type<typeof PostWithVotesSchema> & {
  readonly commentCount?: number;
  readonly tags?: ReadonlyArray<Schema.Schema.Type<typeof TagItemSchema>>;
};

export type PostCardActions = {
  readonly canAddToPlaylist?: boolean;
  readonly canReport?: boolean;
  readonly onAddToPlaylist?: (postId: number) => void;
  readonly onReport?: (postId: number) => void;
  readonly onShare?: (postId: number) => void;
};

const cardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  position: "relative",
  transitionDuration: "150ms",
  transitionProperty: "border-color, box-shadow",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
  _hover: {
    borderColor: "$accent-500",
    boxShadow: "md",
  },
});

const mediaWrapClass = css.class({
  aspectRatio: "16 / 9",
  backgroundColor: "$tone-950",
  overflow: "hidden",
  position: "relative",
  width: "full",
});

const mediaLinkClass = css.class({
  display: "block",
  height: "full",
  width: "full",
});

const thumbnailClass = css.class({
  height: "full",
  objectFit: "contain",
  transitionDuration: "150ms",
  transitionProperty: "filter",
  width: "full",
  _hover: {
    filter: "brightness(0.75)",
  },
});

const mediaBadgeWrapClass = css.class({
  left: 2,
  pointerEvents: "none",
  position: "absolute",
  top: 2,
});

const menuWrapClass = css.class({
  position: "absolute",
  right: 2,
  top: 2,
  zIndex: "10",
});

const menuDetailsClass = css.class({
  position: "relative",
});

const menuSummaryClass = css.class({
  alignItems: "center",
  backgroundColor: "$black/60",
  borderRadius: "full",
  color: "$white",
  cursor: "pointer",
  display: "inline-flex",
  height: 7,
  justifyContent: "center",
  listStyleType: "none",
  width: 7,
  _hover: {
    backgroundColor: "$black/80",
  },
});

const menuPopoverClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "lg",
  display: "flex",
  flexDirection: "column",
  minWidth: "10rem",
  padding: 1,
  position: "absolute",
  right: 0,
  top: "100%",
  marginTop: 1,
  zIndex: "20",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-700",
  },
});

const menuItemClass = css.class({
  alignItems: "center",
  backgroundColor: "transparent",
  borderRadius: "sm",
  borderWidth: 0,
  color: "$tone-800",
  cursor: "pointer",
  display: "flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: 2,
  paddingBlock: 1.5,
  paddingInline: 2.5,
  textAlign: "left",
  width: "full",
  _hover: {
    backgroundColor: "$tone-100",
  },
  _dark: {
    color: "$tone-200",
    _hover: {
      backgroundColor: "$tone-800",
    },
  },
});

const bodyClass = css.class({
  display: "flex",
  flex: "1 1 0%",
  flexDirection: "column",
  gap: 1.5,
  padding: 3,
});

const titleLinkClass = css.class({
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  color: "$tone-900",
  display: "-webkit-box",
  fontSize: "sm",
  fontWeight: "semibold",
  lineHeight: "1.35",
  overflow: "hidden",
  textDecoration: "none",
  _dark: {
    color: "$tone-100",
  },
  _hover: {
    color: "$accent-600",
    textDecoration: "underline",
  },
});

const descriptionClass = css.class({
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 1,
  color: "$tone-600",
  display: "-webkit-box",
  fontSize: "xs",
  overflow: "hidden",
  _dark: {
    color: "$tone-400",
  },
});

const seriesLinkClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  textDecoration: "none",
  _dark: {
    color: "$tone-400",
  },
  _hover: {
    color: "$accent-600",
    textDecoration: "underline",
  },
});

const tagsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
});

const tagLinkClass = css.class({
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-700",
  fontSize: "xs",
  paddingBlock: 0.5,
  paddingInline: 2,
  textDecoration: "none",
  _dark: {
    backgroundColor: "$tone-800",
    color: "$tone-300",
  },
  _hover: {
    backgroundColor: "$accent-100",
    color: "$accent-700",
  },
});

const footerClass = css.class({
  alignItems: "center",
  borderTopColor: "$tone-100",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  color: "$tone-600",
  display: "flex",
  fontSize: "xs",
  justifyContent: "space-between",
  marginTop: "auto",
  paddingTop: 2,
  _dark: {
    borderTopColor: "$tone-800",
    color: "$tone-400",
  },
});

const statsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  fontVariantNumeric: "tabular-nums",
  gap: 3,
});

const statItemClass = css.class({
  alignItems: "center",
  display: "inline-flex",
  gap: 1,
});

const dateClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const closeParentDetails = (target: EventTarget | null) => {
  if (target instanceof HTMLElement) {
    const details = target.closest("details");
    if (details instanceof HTMLDetailsElement) {
      details.open = false;
    }
  }
};

const bindActionsMenu = (element: HTMLElement) => {
  if (
    globalThis.HTMLDetailsElement === undefined ||
    !(element instanceof HTMLDetailsElement)
  ) {
    return;
  }
  const details = element;
  const closeOnOutsidePointer = (event: PointerEvent) => {
    if (!details.isConnected) {
      globalThis.document.removeEventListener(
        "pointerdown",
        closeOnOutsidePointer,
      );
      return;
    }
    if (event.target instanceof Node && details.contains(event.target)) {
      return;
    }
    details.open = false;
  };
  details.addEventListener("toggle", () => {
    if (details.open) {
      globalThis.document.addEventListener(
        "pointerdown",
        closeOnOutsidePointer,
      );
      return;
    }
    globalThis.document.removeEventListener(
      "pointerdown",
      closeOnOutsidePointer,
    );
  });
  details.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !details.open) {
      return;
    }
    event.preventDefault();
    details.open = false;
    details.querySelector("summary")?.focus();
  });
};

export const PostCard = (props: {
  readonly actions?: PostCardActions;
  readonly post: PostCardItem;
}) => {
  const { actions, post } = props;
  const isVideo = post.videoKey !== null;
  const tags = post.tags ?? [];
  const episodeInfo = formatEpisodeInfo(post);
  const createdLabel = formatDateUtc(post.createdAt);

  const handleShare = (event: MouseEvent) => {
    closeParentDetails(event.currentTarget);
    if (actions?.onShare !== undefined) {
      actions.onShare(post.id);
      return;
    }
    if (
      globalThis.window !== undefined &&
      globalThis.navigator?.clipboard !== undefined
    ) {
      const url = `${globalThis.window.location.origin}/posts/${post.id}`;
      void globalThis.navigator.clipboard.writeText(url);
    }
  };

  return (
    <article class={cardClass}>
      <div class={mediaWrapClass}>
        <Link
          aria-label={post.title}
          class={mediaLinkClass}
          params={{ postId: post.id }}
          to={postDetailRoute}
        >
          <img
            alt={post.title}
            class={thumbnailClass}
            loading="lazy"
            src={assetUrl(post.thumbnailKey)}
          />
        </Link>
        <span class={mediaBadgeWrapClass}>
          <Badge tone={isVideo ? "accent" : "neutral"}>
            {isVideo ? <IconFilm size={12} /> : <IconImage size={12} />}
            {isVideo ? "Video" : "Image"}
          </Badge>
        </span>

        <div class={menuWrapClass}>
          <details class={menuDetailsClass} ref={bindActionsMenu}>
            <summary aria-label="Post actions" class={menuSummaryClass}>
              <IconEllipsisVertical size={14} />
            </summary>
            <div class={menuPopoverClass}>
              <button class={menuItemClass} onClick={handleShare} type="button">
                <IconShare2 size={13} />
                Share
              </button>
              {actions?.canAddToPlaylist &&
                actions.onAddToPlaylist !== undefined && (
                  <button
                    class={menuItemClass}
                    onClick={(event) => {
                      closeParentDetails(event.currentTarget);
                      actions.onAddToPlaylist?.(post.id);
                    }}
                    type="button"
                  >
                    <IconBookmarkPlus size={13} />
                    Add to playlist
                  </button>
                )}
              {actions?.canReport && actions.onReport !== undefined && (
                <button
                  class={menuItemClass}
                  onClick={(event) => {
                    closeParentDetails(event.currentTarget);
                    actions.onReport?.(post.id);
                  }}
                  type="button"
                >
                  <IconFlag size={13} />
                  Report
                </button>
              )}
            </div>
          </details>
        </div>
      </div>

      <div class={bodyClass}>
        <Link
          class={titleLinkClass}
          params={{ postId: post.id }}
          to={postDetailRoute}
        >
          {post.title}
        </Link>

        {Show({
          children: () => <p class={descriptionClass}>{post.description}</p>,
          when: () => post.description.trim().length > 0,
        })}

        {Show({
          children: (animeTitle) => (
            <Link
              class={seriesLinkClass}
              params={{ seriesTitle: animeTitle() }}
              to={seriesRoute}
            >
              {() =>
                episodeInfo !== null
                  ? `${animeTitle()} · ${episodeInfo}`
                  : animeTitle()
              }
            </Link>
          ),
          when: () => post.animeTitle,
        })}

        {Show({
          children: (
            <div class={tagsRowClass}>
              {For({
                children: (tag) => (
                  <Link
                    class={tagLinkClass}
                    params={{ tag: tag.name }}
                    to={postsTagRoute}
                  >
                    #{tag.name}
                  </Link>
                ),
                each: () => tags.slice(0, 5),
                key: (tag) => tag.id,
              })}
            </div>
          ),
          when: () => tags.length > 0,
        })}

        <div class={footerClass}>
          <div class={statsRowClass}>
            <span class={statItemClass} title="Likes">
              <IconThumbsUp size={13} />
              {post.likes}
            </span>
            <span class={statItemClass} title="Dislikes">
              <IconThumbsDown size={13} />
              {post.dislikes}
            </span>
            {Show({
              children: (count) => (
                <span class={statItemClass} title="Comments">
                  <IconMessageSquare size={13} />
                  {() => count()}
                </span>
              ),
              when: () =>
                post.commentCount !== undefined ? post.commentCount : false,
            })}
          </div>
          <span class={dateClass}>{createdLabel}</span>
        </div>
      </div>
    </article>
  );
};
