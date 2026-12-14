/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import {
  accountPlaylistDetailRoute,
  postDetailRoute,
  type userPlaylistDetailRoute,
  userPlaylistsRoute,
} from "src/app/route-defs";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { Badge, EmptyState } from "src/ui/feedback";
import { IconChevronLeft, IconFilm, IconPencil } from "src/ui/icons";
import { Pagination } from "src/ui/pagination";

const containerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "5",
});

const topBarClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
  justifyContent: "space-between",
});

const backLinkClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: "1",
  textDecoration: "none",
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

const manageLinkClass = css.class({
  alignItems: "center",
  color: "$accent-600",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: "1.5",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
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
  gap: "2.5",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-100",
  },
});

const descriptionClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-300",
  },
});

const metaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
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

const orphanCardClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "dashed",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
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

const orphanTitleClass = css.class({
  color: "$tone-500",
  fontSize: "sm",
  fontStyle: "italic",
  _dark: {
    color: "$tone-400",
  },
});

const cardMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

export default function UserPlaylistDetailPage(
  match: Route.MatchHandle<typeof userPlaylistDetailRoute>,
) {
  const userId = match.params.id;
  const playlist = () => match.data().playlist;
  const items = () => match.data().data;
  const pagination = () => match.data().meta.pagination;
  const isOwner = () => match.context().user?.id === playlist().user_id;

  return (
    <div class={containerClass}>
      <div class={topBarClass}>
        <Link
          class={backLinkClass}
          params={{ id: userId }}
          to={userPlaylistsRoute}
        >
          <IconChevronLeft size={16} />
          Back to playlists
        </Link>

        {Show({
          children: () => (
            <Link
              class={manageLinkClass}
              params={{ playlistId: match.params.playlistId }}
              to={accountPlaylistDetailRoute}
            >
              <IconPencil size={14} />
              Manage playlist
            </Link>
          ),
          when: isOwner,
        })}
      </div>

      <header class={headerClass}>
        <div class={titleRowClass}>
          <h2 class={titleClass}>{() => playlist().title}</h2>
          <Badge tone={playlist().is_public ? "success" : "neutral"}>
            {() => (playlist().is_public ? "Public" : "Private")}
          </Badge>
        </div>

        {Show({
          children: () => (
            <p class={descriptionClass}>{() => playlist().description}</p>
          ),
          when: () => {
            const desc = playlist().description;
            return desc !== null && desc.length > 0;
          },
        })}

        <span class={metaClass}>
          {() => {
            const count = playlist().post_count;
            return `${count} ${count === 1 ? "post" : "posts"}`;
          }}
        </span>
      </header>

      {Show({
        children: () => (
          <>
            <div class={gridClass}>
              {For({
                children: (item) => {
                  if ("orphan" in item) {
                    return (
                      <article class={orphanCardClass}>
                        <div class={thumbBoxClass}>
                          <IconFilm size={24} />
                        </div>
                        <div class={cardBodyClass}>
                          <span class={orphanTitleClass}>Deleted post</span>
                          <span class={cardMetaClass}>
                            Post #{item.post_id} is no longer available
                          </span>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <Link
                      class={cardClass}
                      params={{ postId: item.post_id }}
                      to={postDetailRoute}
                    >
                      <div class={thumbBoxClass}>
                        {item.thumbnail_key !== null ? (
                          <img
                            alt={item.title ?? `Post #${item.post_id}`}
                            class={thumbImgClass}
                            loading="lazy"
                            src={assetUrl(item.thumbnail_key)}
                          />
                        ) : (
                          <IconFilm size={24} />
                        )}
                      </div>
                      <div class={cardBodyClass}>
                        <span class={cardTitleClass}>
                          {item.title ?? `Post #${item.post_id}`}
                        </span>
                        {item.user_name !== null && (
                          <span class={cardMetaClass}>by {item.user_name}</span>
                        )}
                      </div>
                    </Link>
                  );
                },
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
            description="No posts have been added to this playlist yet."
            title="This playlist is empty"
          />
        ),
        when: () => items().length > 0,
      })}
    </div>
  );
}
