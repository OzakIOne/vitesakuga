/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import {
  type accountLikedRoute,
  accountPlaylistsRoute,
  postDetailRoute,
  postsRoute,
} from "src/app/route-defs";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { Badge, EmptyState } from "src/ui/feedback";
import { IconChevronLeft, IconFilm } from "src/ui/icons";
import { Pagination } from "src/ui/pagination";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: "6",
  paddingInline: "4",
  width: "full",
});

const backLinkClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: "1",
  textDecoration: "none",
  width: "fit",
  _hover: {
    color: "$tone-900",
  },
  _dark: {
    color: "$tone-400",
    _hover: {
      color: "$tone-100",
    },
  },
});

const headerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "2",
});

const titleRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-100",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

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
  flexDirection: "column",
  gap: "1",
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

const cardMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const browseLinkClass = css.class({
  color: "$accent-600",
  fontSize: "sm",
  fontWeight: "medium",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

export default function LikedPostsPage(
  match: Route.MatchHandle<typeof accountLikedRoute>,
) {
  const items = () => match.data().data;
  const pagination = () => match.data().meta.pagination;
  const totalCount = () => match.data().playlist.post_count;

  return (
    <section class={pageClass}>
      <Link class={backLinkClass} to={accountPlaylistsRoute}>
        <IconChevronLeft size={16} />
        Back to My Playlists
      </Link>

      <header class={headerClass}>
        <div class={titleRowClass}>
          <h1 class={titleClass}>Liked Posts</h1>
          <Badge tone="neutral">Private</Badge>
        </div>
        <p class={subtitleClass}>
          {() => {
            const count = totalCount();
            return `${count} ${count === 1 ? "post" : "posts"}`;
          }}
        </p>
      </header>

      {Show({
        children: () => (
          <>
            <div class={gridClass}>
              {For({
                children: (item) => (
                  <Link
                    class={cardClass}
                    params={{ postId: item.post_id }}
                    to={postDetailRoute}
                  >
                    <div class={thumbBoxClass}>
                      {item.thumbnail_key.length > 0 ? (
                        <img
                          alt={item.title}
                          class={thumbImgClass}
                          loading="lazy"
                          src={assetUrl(item.thumbnail_key)}
                        />
                      ) : (
                        <IconFilm size={24} />
                      )}
                    </div>
                    <div class={cardBodyClass}>
                      <span class={cardTitleClass}>{item.title}</span>
                      {item.user_name !== null && (
                        <span class={cardMetaClass}>by {item.user_name}</span>
                      )}
                    </div>
                  </Link>
                ),
                each: items,
                key: (item) => item.post_id,
              })}
            </div>

            {Show({
              children: () => (
                <Pagination
                  currentPage={() => match.search().page}
                  onPageChange={(page) => {
                    match.setSearch({ page });
                  }}
                  totalPages={() => Math.max(1, pagination().totalPages)}
                />
              ),
              when: () => pagination().totalPages > 1,
            })}
          </>
        ),
        fallback: (
          <EmptyState
            action={
              <Link class={browseLinkClass} to={postsRoute}>
                Browse posts
              </Link>
            }
            description="Like posts while browsing to collect them here."
            title="No liked posts yet"
          />
        ),
        when: () => items().length > 0,
      })}
    </section>
  );
}
