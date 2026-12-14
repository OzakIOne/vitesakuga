/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { For, Show } from "sigil/render";
import { Link, Outlet, type Route, Router } from "sigil/router";
import {
  userIndexRoute,
  userPlaylistsRoute,
  type userRoute,
} from "src/app/route-defs";
import type { ContributorProfileBadge } from "src/lib/users/users.schema";
import { css } from "src/styles/css";
import { Badge } from "src/ui/feedback";
import { IconUser } from "src/ui/icons";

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

const profileCardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "5",
  padding: "5",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const headerTopClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "4",
});

const avatarClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-500",
  display: "flex",
  flexShrink: "0",
  height: "16",
  justifyContent: "center",
  overflow: "hidden",
  width: "16",
  _dark: {
    backgroundColor: "$tone-800",
    color: "$tone-400",
  },
});

const avatarImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const identityClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
  minWidth: "0",
});

const nameRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
});

const nameClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-100",
  },
});

const handleClass = css.class({
  color: "$tone-500",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const badgesRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "1.5",
});

const statsGridClass = css.class({
  borderTopColor: "$tone-200",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  display: "grid",
  gap: "3",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  paddingTop: "4",
  sm: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  md: {
    gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  },
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const statItemClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "0.5",
});

const statValueClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const statLabelClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const tabsNavClass = css.class({
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  gap: "1",
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const tabLinkClass = css.class({
  borderBottomColor: "transparent",
  borderBottomStyle: "solid",
  borderBottomWidth: "2px",
  color: "$tone-600",
  fontSize: "sm",
  fontWeight: "medium",
  marginBottom: "-1px",
  paddingBlock: "2.5",
  paddingInline: "4",
  textDecoration: "none",
  transitionDuration: "fast",
  transitionProperty: "colors",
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

const tabActiveClass = css.class({
  borderBottomColor: "$accent-600",
  color: "$accent-600",
  _dark: {
    borderBottomColor: "$accent-400",
    color: "$accent-400",
  },
});

const badgeToneForColor = (
  color: ContributorProfileBadge["color"],
): "accent" | "danger" | "neutral" | "success" | "warning" => {
  if (color === "blue") return "accent";
  if (color === "green") return "success";
  if (color === "orange") return "warning";
  if (color === "red") return "danger";
  return "neutral";
};

const formatRole = (role: string): string =>
  role.length > 0 ? `${role.charAt(0).toUpperCase()}${role.slice(1)}` : role;

export default function UserLayoutPage(
  match: Route.MatchHandle<typeof userRoute>,
) {
  return Effect.gen(function* () {
    const router = yield* Router;
    const profile = () => match.data();
    const userId = match.params.id;
    const isPlaylistsActive = () =>
      router.location().pathname.includes(`/users/${userId}/playlists`);

    return (
      <section class={pageClass}>
        <header class={profileCardClass}>
          <div class={headerTopClass}>
            <div class={avatarClass}>
              {Show({
                children: () => (
                  <img
                    alt={() => profile().name}
                    class={avatarImgClass}
                    src={() => profile().image ?? ""}
                  />
                ),
                fallback: <IconUser size={28} />,
                when: () => {
                  const img = profile().image;
                  return img !== null && img.length > 0;
                },
              })}
            </div>

            <div class={identityClass}>
              <div class={nameRowClass}>
                <h1 class={nameClass}>{() => profile().name}</h1>
                <Badge tone="accent">{() => formatRole(profile().role)}</Badge>
              </div>
              <span class={handleClass}>{() => `@${profile().username}`}</span>
              {Show({
                children: () => (
                  <div class={badgesRowClass}>
                    {For({
                      children: (badge) => (
                        <Badge tone={badgeToneForColor(badge.color)}>
                          {badge.label}
                        </Badge>
                      ),
                      each: () => profile().badges,
                      key: (badge) => badge.id,
                    })}
                  </div>
                ),
                when: () => profile().badges.length > 0,
              })}
            </div>
          </div>

          <dl class={statsGridClass}>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Posts</dt>
              <dd class={statValueClass}>{() => profile().posts}</dd>
            </div>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Public Playlists</dt>
              <dd class={statValueClass}>
                {() => profile().publicPlaylistCount}
              </dd>
            </div>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Likes Received</dt>
              <dd class={statValueClass}>{() => profile().likesReceived}</dd>
            </div>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Comments</dt>
              <dd class={statValueClass}>{() => profile().comments}</dd>
            </div>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Accepted Edits</dt>
              <dd class={statValueClass}>{() => profile().acceptedEdits}</dd>
            </div>
            <div class={statItemClass}>
              <dt class={statLabelClass}>Points</dt>
              <dd class={statValueClass}>{() => profile().points}</dd>
            </div>
          </dl>
        </header>

        <nav aria-label="Contributor sections" class={tabsNavClass}>
          <Link
            class={tabLinkClass}
            exact
            params={{ id: userId }}
            to={userIndexRoute}
          >
            <span class={[() => !isPlaylistsActive() && tabActiveClass]}>
              {() => `Posts (${profile().posts})`}
            </span>
          </Link>
          <Link
            class={tabLinkClass}
            params={{ id: userId }}
            to={userPlaylistsRoute}
          >
            <span class={[() => isPlaylistsActive() && tabActiveClass]}>
              {() => `Playlists (${profile().publicPlaylistCount})`}
            </span>
          </Link>
        </nav>

        <Outlet />
      </section>
    );
  });
}
