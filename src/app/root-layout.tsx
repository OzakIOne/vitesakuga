/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import { Link, Outlet, Router } from "sigil/router";
import { hasPermission } from "src/lib/auth/capabilities";
import authClient from "src/lib/auth/client";
import type { UserSessionContextSchema } from "src/lib/api/auth";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";
import { Button, IconButton } from "src/ui/button";
import { Alert } from "src/ui/feedback";
import {
  IconMenu,
  IconMonitor,
  IconMoon,
  IconSun,
  IconX,
} from "src/ui/icons";
import { ToasterView } from "src/ui/toaster-view";

import { ColorModeService } from "./color-mode";
import {
  accountPlaylistsRoute,
  accountRoute,
  adminRoute,
  convertRoute,
  helpRoute,
  indexRoute,
  loginRoute,
  newsIndexRoute,
  notificationsRoute,
  playlistsRoute,
  postsRoute,
  randomRoute,
  signupRoute,
  uploadRoute,
  usersRoute,
  wikiIndexRoute,
} from "./route-defs";
import { ToasterService } from "./toaster";

const shellClass = css.class({
  backgroundColor: "bg",
  color: "fg",
  display: "flex",
  flexDirection: "column",
  minHeight: "screen",
});

const skipLinkClass = css.class({
  backgroundColor: "accent.solid",
  borderRadius: "md",
  color: "accent.contrast",
  left: "2",
  paddingBlock: "2",
  paddingInline: "3",
  position: "fixed",
  top: "-16",
  zIndex: "overlay",
  _focusVisible: {
    top: "2",
  },
});

const headerClass = css.class({
  backgroundColor: "bg.panel",
  borderBottomColor: "border.subtle",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  position: "sticky",
  top: "0",
  zIndex: "sticky",
});

const navClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "4",
  justifyContent: "space-between",
  marginInline: "auto",
  maxWidth: "7xl",
  minHeight: "14",
  paddingInline: "4",
  width: "full",
});

const brandClass = css.class({
  color: "fg",
  fontSize: "lg",
  fontWeight: "bold",
  textDecoration: "none",
});

const navLinksClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "1",
});

const navLinkClass = css.class({
  borderRadius: "md",
  color: "fg.muted",
  fontSize: "sm",
  fontWeight: "medium",
  paddingBlock: "1.5",
  paddingInline: "2.5",
  textDecoration: "none",
  transitionDuration: "fast",
  transitionProperty: "colors",
  _hover: {
    backgroundColor: "bg.muted",
    color: "fg",
  },
});

const actionsClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "2",
});

const mainClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  width: "full",
});

const suspendedBannerClass = css.class({
  marginInline: "auto",
  maxWidth: "7xl",
  paddingInline: "4",
  paddingTop: "4",
  width: "full",
});

const progressBarClass = css.class({
  backgroundColor: "accent.solid",
  height: "0.5",
  left: "0",
  position: "fixed",
  top: "0",
  transitionDuration: "fast",
  transitionProperty: "opacity",
  width: "full",
  zIndex: "overlay",
});

const progressHiddenClass = css.class({
  opacity: 0,
  pointerEvents: "none",
});

const mobileDrawerClass = css.class({
  backgroundColor: "bg.panel",
  borderBottomColor: "border",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "2",
  padding: "4",
});

const menuToggleMachine = valueMachine({
  events: {
    Close: {},
    Toggle: {},
  },
  initial: false,
  name: "root-mobile-menu",
  on: {
    Close: () => false,
    Toggle: (open) => !open,
  },
  schema: Schema.Boolean,
});

export const RootLayout = (match: {
  readonly context: () => typeof UserSessionContextSchema.Type;
}) =>
  Effect.gen(function* () {
    const router = yield* Router;
    const toaster = yield* ToasterService;
    const colorMode = yield* ColorModeService;
    const menu = yield* useMachine(menuToggleMachine);
    const pending = router.pending;

    const user = () => match.context().user;
    const capabilities = () => match.context().capabilities;
    const isStaff = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "moderation:view",
      });
    const canUpload = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "posts:create",
      });

    const handleSignOut = () => {
      void authClient.signOut().then(() => {
        toaster.push({ kind: "info", title: "Signed out" });
        if (typeof window !== "undefined") {
          window.location.assign("/");
        }
      });
    };

    const cycleTheme = () => {
      const current = colorMode.preference();
      const next =
        current === "system"
          ? "light"
          : current === "light"
            ? "dark"
            : "system";
      colorMode.setPreference(next);
    };

    return (
      <div class={shellClass}>
        <div
          aria-busy={() => (pending() ? "true" : "false")}
          aria-label="Loading next page"
          class={[progressBarClass, () => !pending() && progressHiddenClass]}
          role="progressbar"
        />
        <a class={skipLinkClass} href="#main-content">
          Skip to content
        </a>
        <header class={headerClass}>
          <nav aria-label="Main navigation" class={navClass}>
            <div class={actionsClass}>
              <Link class={brandClass} to={indexRoute}>
                ViteSakuga
              </Link>
              <div class={navLinksClass}>
                <Link class={navLinkClass} to={postsRoute}>
                  Posts
                </Link>
                <Link class={navLinkClass} to={playlistsRoute}>
                  Playlists
                </Link>
                <Link class={navLinkClass} to={usersRoute}>
                  Users
                </Link>
                <Link class={navLinkClass} to={randomRoute}>
                  Random
                </Link>
                <Link class={navLinkClass} to={convertRoute}>
                  Convert
                </Link>
                <Link class={navLinkClass} to={wikiIndexRoute}>
                  Wiki
                </Link>
                <Link class={navLinkClass} to={newsIndexRoute}>
                  News
                </Link>
                <Link class={navLinkClass} to={helpRoute}>
                  Help
                </Link>
              </div>
            </div>

            <div class={actionsClass}>
              <IconButton
                aria-label="Toggle color theme"
                onClick={cycleTheme}
                size="sm"
                variant="ghost"
              >
                {() => {
                  const pref = colorMode.preference();
                  if (pref === "light") return <IconSun size={16} />;
                  if (pref === "dark") return <IconMoon size={16} />;
                  return <IconMonitor size={16} />;
                }}
              </IconButton>

              {Show({
                children: () => (
                  <div class={actionsClass}>
                    {Show({
                      children: () => (
                        <Link class={navLinkClass} to={uploadRoute}>
                          Upload
                        </Link>
                      ),
                      when: canUpload,
                    })}
                    <Link class={navLinkClass} to={accountPlaylistsRoute}>
                      My Playlists
                    </Link>
                    <Link class={navLinkClass} to={notificationsRoute}>
                      Notifications
                    </Link>
                    <Link class={navLinkClass} to={accountRoute}>
                      {() => user()?.name ?? "Account"}
                    </Link>
                    {Show({
                      children: () => (
                        <Link class={navLinkClass} to={adminRoute}>
                          Admin
                        </Link>
                      ),
                      when: isStaff,
                    })}
                    <Button
                      onClick={handleSignOut}
                      size="sm"
                      variant="outline"
                    >
                      Sign Out
                    </Button>
                  </div>
                ),
                fallback: (
                  <div class={actionsClass}>
                    <Link class={navLinkClass} to={loginRoute}>
                      Login
                    </Link>
                    <Link class={navLinkClass} to={signupRoute}>
                      Sign Up
                    </Link>
                  </div>
                ),
                when: () => user() !== null,
              })}

              <IconButton
                aria-label="Toggle navigation menu"
                onClick={() => menu.send.Toggle()}
                size="sm"
                variant="ghost"
              >
                {() =>
                  menu.value() ? <IconX size={18} /> : <IconMenu size={18} />
                }
              </IconButton>
            </div>
          </nav>

          {Show({
            children: () => (
              <div class={mobileDrawerClass}>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={postsRoute}
                >
                  Posts
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={playlistsRoute}
                >
                  Playlists
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={usersRoute}
                >
                  Users
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={convertRoute}
                >
                  Convert
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={wikiIndexRoute}
                >
                  Wiki
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={newsIndexRoute}
                >
                  News
                </Link>
                <Link
                  class={navLinkClass}
                  onClick={() => menu.send.Close()}
                  to={helpRoute}
                >
                  Help
                </Link>
              </div>
            ),
            when: menu.value,
          })}
        </header>

        <main class={mainClass} id="main-content" tabindex={-1}>
          {Show({
            children: () => (
              <div class={suspendedBannerClass}>
                <Alert status="warning" title="Account suspended">
                  {() =>
                    capabilities().suspensionReason ??
                    "Your account is currently suspended from making changes."
                  }
                </Alert>
              </div>
            ),
            when: () => capabilities().suspended,
          })}
          <Outlet />
        </main>

        <div
          aria-atomic="true"
          aria-live="polite"
          class={srOnlyClass}
          id="route-announcer"
        />

        <ToasterView
          items={toaster.items}
          onDismiss={(id) => toaster.dismiss(id)}
        />
      </div>
    );
  });
