/** @jsxImportSource @sigil/jsx */
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { userRoute, type usersRoute } from "src/app/route-defs";
import { css } from "src/styles/css";
import { EmptyState } from "src/ui/feedback";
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
  alignItems: "center",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "inherit",
  display: "flex",
  gap: "3.5",
  padding: "4",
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

const avatarClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-500",
  display: "flex",
  flexShrink: "0",
  height: "12",
  justifyContent: "center",
  overflow: "hidden",
  width: "12",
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

const userNameClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  _dark: {
    color: "$tone-100",
  },
});

export default function UsersPage(match: Route.MatchHandle<typeof usersRoute>) {
  const users = () => match.data();

  return (
    <section class={pageClass}>
      <header class={headerClass}>
        <h1 class={titleClass}>Contributors</h1>
        <p class={subtitleClass}>
          Members who upload, curate, and organize the ViteSakuga archive.
        </p>
      </header>

      {Show({
        children: () => (
          <div class={gridClass}>
            {For({
              children: (user) => (
                <Link class={cardClass} params={{ id: user.id }} to={userRoute}>
                  <div class={avatarClass}>
                    {user.image !== null && user.image.length > 0 ? (
                      <img
                        alt={user.name}
                        class={avatarImgClass}
                        loading="lazy"
                        src={user.image}
                      />
                    ) : (
                      <IconUser size={22} />
                    )}
                  </div>
                  <span class={userNameClass}>{user.name}</span>
                </Link>
              ),
              each: users,
              key: (user) => user.id,
            })}
          </div>
        ),
        fallback: (
          <EmptyState
            description="Contributor profiles will appear after members join."
            title="No contributors yet"
          />
        ),
        when: () => users().length > 0,
      })}
    </section>
  );
}
