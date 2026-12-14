/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { postDetailRoute, type userIndexRoute } from "src/app/route-defs";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { EmptyState } from "src/ui/feedback";
import { IconFilm, IconThumbsDown, IconThumbsUp } from "src/ui/icons";

const gridClass = css.class({
  display: "grid",
  gap: "4",
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  md: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const cardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "inherit",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  textDecoration: "none",
  transitionDuration: "fast",
  transitionProperty: "colors",
  _hover: {
    borderColor: "$accent-500",
  },
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
    _hover: {
      borderColor: "$accent-400",
    },
  },
});

const thumbBoxClass = css.class({
  alignItems: "center",
  aspectRatio: "16 / 9",
  backgroundColor: "$tone-900",
  color: "$tone-400",
  display: "flex",
  justifyContent: "center",
  overflow: "hidden",
  width: "full",
  _dark: {
    backgroundColor: "$tone-950",
  },
});

const thumbImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const cardBodyClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  gap: "1.5",
  padding: "3",
});

const cardTitleClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  lineHeight: "snug",
  _dark: {
    color: "$tone-100",
  },
});

const seriesClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const votesRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  fontSize: "xs",
  gap: "3",
  marginTop: "auto",
  paddingTop: "1",
  _dark: {
    color: "$tone-400",
  },
});

const voteStatClass = css.class({
  alignItems: "center",
  display: "inline-flex",
  gap: "1",
});

export default function UserPostsPage(
  match: Route.MatchHandle<typeof userIndexRoute>,
) {
  const posts = () => match.data().data;

  return Show({
    children: () => (
      <div class={gridClass}>
        {For({
          children: (post) => (
            <Link
              class={cardClass}
              params={{ postId: post.id }}
              to={postDetailRoute}
            >
              <div class={thumbBoxClass}>
                {post.thumbnailKey.length > 0 ? (
                  <img
                    alt={post.title}
                    class={thumbImgClass}
                    loading="lazy"
                    src={assetUrl(post.thumbnailKey)}
                  />
                ) : (
                  <IconFilm size={24} />
                )}
              </div>
              <div class={cardBodyClass}>
                <span class={cardTitleClass}>{post.title}</span>
                {post.animeTitle !== null && post.animeTitle.length > 0 && (
                  <span class={seriesClass}>{post.animeTitle}</span>
                )}
                <div class={votesRowClass}>
                  <span class={voteStatClass}>
                    <IconThumbsUp size={12} />
                    {post.likes}
                  </span>
                  <span class={voteStatClass}>
                    <IconThumbsDown size={12} />
                    {post.dislikes}
                  </span>
                </div>
              </div>
            </Link>
          ),
          each: posts,
          key: (post) => post.id,
        })}
      </div>
    ),
    fallback: (
      <EmptyState
        description="This contributor has not published any posts yet."
        title="No posts yet"
      />
    ),
    when: () => posts().length > 0,
  });
}
