/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import {
  type playlistsRoute,
  userPlaylistDetailRoute,
} from "src/app/route-defs";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { EmptyState } from "src/ui/feedback";
import { IconFilm } from "src/ui/icons";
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

const headerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1",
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
  flex: "1",
  flexDirection: "column",
  gap: "1.5",
  padding: "3.5",
});

const cardTitleClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  lineHeight: "snug",
  _dark: {
    color: "$tone-100",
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
  fontSize: "xs",
  gap: "2",
  justifyContent: "space-between",
  marginTop: "auto",
  paddingTop: "1",
  _dark: {
    color: "$tone-400",
  },
});

export default function PublicPlaylistsPage(
  match: Route.MatchHandle<typeof playlistsRoute>,
) {
  const playlists = () => match.data().data;
  const pagination = () => match.data().meta.pagination;

  return (
    <section class={pageClass}>
      <header class={headerClass}>
        <h1 class={titleClass}>Public Playlists</h1>
        <p class={subtitleClass}>
          Curated animation collections shared by ViteSakuga contributors.
        </p>
      </header>

      {Show({
        children: () => (
          <>
            <div class={gridClass}>
              {For({
                children: (playlist) => (
                  <Link
                    class={cardClass}
                    params={{
                      id: playlist.user_id,
                      playlistId: playlist.id,
                    }}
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
                    <div class={cardBodyClass}>
                      <span class={cardTitleClass}>{playlist.title}</span>
                      {playlist.description !== null &&
                        playlist.description.length > 0 && (
                          <p class={cardDescClass}>{playlist.description}</p>
                        )}
                      <div class={metaRowClass}>
                        <span>by {playlist.user_name}</span>
                        <span>
                          {playlist.post_count}{" "}
                          {playlist.post_count === 1 ? "post" : "posts"}
                        </span>
                      </div>
                    </div>
                  </Link>
                ),
                each: playlists,
                key: (playlist) => playlist.id,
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
            description="Public playlists created by members will appear here."
            title="No public playlists yet"
          />
        ),
        when: () => playlists().length > 0,
      })}
    </section>
  );
}
