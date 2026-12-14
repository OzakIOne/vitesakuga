/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { Show } from "sigil/render";
import { Link, Outlet, type Route, Router } from "sigil/router";
import {
  adminPromotionsRoute,
  adminReportsRoute,
  adminRolesRoute,
  type adminRoute,
  adminStorageRoute,
  adminSuggestionsRoute,
} from "src/app/route-defs";
import { hasPermission } from "src/lib/auth/capabilities";
import { css } from "src/styles/css";

const containerClass = css.class({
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
  gap: "2",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const tabNavClass = css.class({
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: "1",
  paddingBottom: "2",
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const tabResetClass = css.class({
  textDecoration: "none",
});

const tabLinkClass = css.class({
  borderRadius: "md",
  color: "$tone-600",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  paddingBlock: "2",
  paddingInline: "3",
  transitionDuration: "fast",
  transitionProperty: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$tone-900",
  },
  _dark: {
    color: "$tone-300",
    _hover: {
      backgroundColor: "$tone-800",
      color: "$tone-50",
    },
  },
});

const tabLinkActiveClass = css.class({
  backgroundColor: "$accent-600",
  color: "$white",
  _hover: {
    backgroundColor: "$accent-700",
    color: "$white",
  },
  _dark: {
    backgroundColor: "$accent-500",
    color: "$white",
    _hover: {
      backgroundColor: "$accent-400",
      color: "$white",
    },
  },
});

const contentClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
});

export default (match: Route.MatchHandle<typeof adminRoute>) =>
  Effect.gen(function* () {
    const router = yield* Router;
    const capabilities = () => match.context().capabilities;
    const pathname = () => router.location().pathname;

    const canReviewPromotions = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "promotions:review",
      });
    const canViewModeration = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "moderation:view",
      });
    const canAssignRoles = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "roles:assign",
      });
    const canMaintainStorage = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "storage:maintain",
      });
    const canApproveEdits = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "edits:approve",
      });

    return (
      <section class={containerClass}>
        <header class={headerClass}>
          <h1 class={titleClass}>Administration</h1>
          <p class={subtitleClass}>
            Moderation, promotions, roles, edit suggestions, and storage tools.
          </p>
        </header>

        <nav aria-label="Admin sections" class={tabNavClass}>
          <Show when={canReviewPromotions}>
            <Link class={tabResetClass} to={adminPromotionsRoute}>
              <span
                class={[
                  tabLinkClass,
                  () =>
                    pathname().startsWith("/admin/promotions") &&
                    tabLinkActiveClass,
                ]}
              >
                Promotions
              </span>
            </Link>
          </Show>

          <Show when={canViewModeration}>
            <Link class={tabResetClass} to={adminReportsRoute}>
              <span
                class={[
                  tabLinkClass,
                  () =>
                    pathname().startsWith("/admin/reports") &&
                    tabLinkActiveClass,
                ]}
              >
                Reports
              </span>
            </Link>
          </Show>

          <Show when={canApproveEdits}>
            <Link class={tabResetClass} to={adminSuggestionsRoute}>
              <span
                class={[
                  tabLinkClass,
                  () =>
                    pathname().startsWith("/admin/suggestions") &&
                    tabLinkActiveClass,
                ]}
              >
                Suggestions
              </span>
            </Link>
          </Show>

          <Show when={canAssignRoles}>
            <Link class={tabResetClass} to={adminRolesRoute}>
              <span
                class={[
                  tabLinkClass,
                  () =>
                    pathname().startsWith("/admin/roles") && tabLinkActiveClass,
                ]}
              >
                Roles
              </span>
            </Link>
          </Show>

          <Show when={canMaintainStorage}>
            <Link class={tabResetClass} to={adminStorageRoute}>
              <span
                class={[
                  tabLinkClass,
                  () =>
                    pathname().startsWith("/admin/storage") &&
                    tabLinkActiveClass,
                ]}
              >
                Storage
              </span>
            </Link>
          </Show>
        </nav>

        <div class={contentClass}>
          <Outlet />
        </div>
      </section>
    );
  });
