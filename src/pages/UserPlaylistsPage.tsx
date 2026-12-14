/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import {
  accountPlaylistDetailRoute,
  accountPlaylistsRoute,
  userPlaylistDetailRoute,
  type userPlaylistsRoute,
} from "src/app/route-defs";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { Badge, EmptyState } from "src/ui/feedback";
import { IconFilm, IconPencil } from "src/ui/icons";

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
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const thumbLinkClass = css.class({
  display: "block",
  textDecoration: "none",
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
  gap: "2",
  padding: "3.5",
});

const cardTitleLinkClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  lineHeight: "snug",
  textDecoration: "none",
  _hover: {
    color: "$accent-600",
  },
  _dark: {
    color: "$tone-100",
    _hover: {
      color: "$accent-400",
    },
  },
});

const cardDescClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  lineHeight: "normal",
  _dark: {
    color: "$tone-400",
  },
});

const metaRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  flexWrap: "wrap",
  fontSize: "xs",
  gap: "2",
  marginTop: "auto",
  _dark: {
    color: "$tone-400",
  },
});

const cardFooterClass = css.class({
  alignItems: "center",
  borderTopColor: "$tone-200",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  display: "flex",
  justifyContent: "flex-end",
  paddingBlock: "2.5",
  paddingInline: "3.5",
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const manageLinkClass = css.class({
  alignItems: "center",
  color: "$accent-600",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: "1",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

export default function UserPlaylistsPage(
  match: Route.MatchHandle<typeof userPlaylistsRoute>,
) {
  const userId = match.params.id;
  const playlists = () => match.data();
  const isOwner = () => match.context().user?.id === userId;

  return Show({
    children: () => (
      <div class={gridClass}>
        {For({
          children: (playlist) => (
            <article class={cardClass}>
              <Link
                class={thumbLinkClass}
                params={{ id: userId, playlistId: playlist.id }}
                to={userPlaylistDetailRoute}
              >
                <div class={thumbBoxClass}>
                  {playlist.thumbnail_key !== null ? (
                    <img
                      alt={playlist.title}
                      class={thumbImgClass}
                      loading="lazy"
                      src={assetUrl(playlist.thumbnail_key)}
                    />
                  ) : (
                    <IconFilm size={28} />
                  )}
                </div>
              </Link>

              <div class={cardBodyClass}>
                <Link
                  class={cardTitleLinkClass}
                  params={{ id: userId, playlistId: playlist.id }}
                  to={userPlaylistDetailRoute}
                >
                  {playlist.title}
                </Link>
                {playlist.description !== null &&
                  playlist.description.length > 0 && (
                    <p class={cardDescClass}>{playlist.description}</p>
                  )}
                <div class={metaRowClass}>
                  <span>
                    {playlist.post_count}{" "}
                    {playlist.post_count === 1 ? "post" : "posts"}
                  </span>
                  {Show({
                    children: () => (
                      <Badge tone={playlist.is_public ? "success" : "neutral"}>
                        {playlist.is_public ? "Public" : "Private"}
                      </Badge>
                    ),
                    when: isOwner,
                  })}
                </div>
              </div>

              {Show({
                children: () => (
                  <div class={cardFooterClass}>
                    <Link
                      class={manageLinkClass}
                      params={{ playlistId: playlist.id }}
                      to={accountPlaylistDetailRoute}
                    >
                      <IconPencil size={13} />
                      Manage
                    </Link>
                  </div>
                ),
                when: isOwner,
              })}
            </article>
          ),
          each: playlists,
          key: (playlist) => playlist.id,
        })}
      </div>
    ),
    fallback: (
      <EmptyState
        action={Show({
          children: () => (
            <Link class={manageLinkClass} to={accountPlaylistsRoute}>
              Manage your playlists
            </Link>
          ),
          when: isOwner,
        })}
        description="This contributor has not shared any public playlists yet."
        title="No playlists yet"
      />
    ),
    when: () => playlists().length > 0,
  });
}
