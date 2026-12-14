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
import { css } from "src/styles/css";
import { Badge } from "src/ui/feedback";
import {
  IconFilm,
  IconImage,
  IconMessageSquare,
  IconThumbsDown,
  IconThumbsUp,
} from "src/ui/icons";

export type PostCardItem = Schema.Schema.Type<typeof PostWithVotesSchema> & {
  readonly commentCount?: number;
  readonly tags?: ReadonlyArray<Schema.Schema.Type<typeof TagItemSchema>>;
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

const mediaLinkClass = css.class({
  aspectRatio: "16 / 9",
  backgroundColor: "$tone-950",
  display: "block",
  overflow: "hidden",
  position: "relative",
  width: "100%",
});

const thumbnailClass = css.class({
  height: "100%",
  objectFit: "cover",
  width: "100%",
});

const mediaBadgeWrapClass = css.class({
  left: "2",
  position: "absolute",
  top: "2",
});

const bodyClass = css.class({
  display: "flex",
  flex: "1 1 0%",
  flexDirection: "column",
  gap: 2,
  padding: 3,
});

const titleLinkClass = css.class({
  color: "$tone-900",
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
  gap: 3,
});

const statItemClass = css.class({
  alignItems: "center",
  display: "inline-flex",
  gap: 1,
});

export const PostCard = (props: { readonly post: PostCardItem }) => {
  const { post } = props;
  const isVideo = post.videoKey !== null;
  const score = post.likes - post.dislikes;
  const tags = post.tags ?? [];

  return (
    <article class={cardClass}>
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
        <span class={mediaBadgeWrapClass}>
          <Badge tone={isVideo ? "accent" : "neutral"}>
            {isVideo ? <IconFilm size={12} /> : <IconImage size={12} />}
            {isVideo ? "Video" : "Image"}
          </Badge>
        </span>
      </Link>

      <div class={bodyClass}>
        <Link
          class={titleLinkClass}
          params={{ postId: post.id }}
          to={postDetailRoute}
        >
          {post.title}
        </Link>

        {Show({
          children: (animeTitle) => (
            <Link
              class={seriesLinkClass}
              params={{ seriesTitle: animeTitle() }}
              to={seriesRoute}
            >
              {() =>
                post.episodeNumber !== null
                  ? `${animeTitle()} · Ep ${post.episodeNumber}`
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
            <span class={statItemClass} title={`Score: ${score}`}>
              <IconThumbsUp size={13} />
              {post.likes}
            </span>
            <span class={statItemClass} title="Dislikes">
              <IconThumbsDown size={13} />
              {post.dislikes}
            </span>
            <span title="Net vote score">
              {score >= 0 ? `+${score}` : String(score)}
            </span>
          </div>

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
      </div>
    </article>
  );
};
