/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import { Link, Outlet, Router } from "sigil/router";
import { watch } from "sigil/signal";
import type { UserSessionContextSchema } from "src/lib/api/auth";
import { fetchNotifications } from "src/lib/api/notifications";
import { hasPermission } from "src/lib/auth/capabilities";
import authClient from "src/lib/auth/client";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";
import { Button, IconButton } from "src/ui/button";
import {
  IconCheck,
  IconMenu,
  IconMonitor,
  IconMoon,
  IconSun,
  IconX,
} from "src/ui/icons";
import { ToasterView } from "src/ui/toaster-view";

import { COLOR_MODE_OPTIONS, ColorModeService } from "./color-mode";
import { GlobalShortcuts } from "./global-shortcuts";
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
  backgroundColor: "$white",
  color: "$tone-900",
  display: "flex",
  flexDirection: "column",
  minHeight: "100dvh",
  _dark: {
    backgroundColor: "$tone-950",
    color: "$tone-100",
  },
});

const skipLinkClass = css.class({
  borderWidth: 0,
  clipPath: "inset(50%)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
  _focus: {
    backgroundColor: "$white",
    borderColor: "$tone-300",
    borderRadius: "md",
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: "md",
    clipPath: "none",
    color: "$tone-900",
    fontSize: "sm",
    fontWeight: "medium",
    height: "auto",
    left: 2,
    margin: 0,
    outlineColor: "$accent-500/60",
    outlineStyle: "solid",
    outlineWidth: "2px",
    overflow: "visible",
    paddingBlock: 2,
    paddingInline: 3,
    position: "fixed",
    textDecoration: "none",
    top: 2,
    width: "auto",
    zIndex: "50",
  },
  _dark: {
    _focus: {
      backgroundColor: "$tone-900",
      borderColor: "$tone-700",
      color: "$tone-100",
    },
  },
});

const headerClass = css.class({
  backdropFilter: "blur(8px)",
  backgroundColor: "$white/95",
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  position: "sticky",
  top: 0,
  zIndex: "10",
  _dark: {
    backgroundColor: "$tone-950/95",
    borderBottomColor: "$tone-800",
  },
});

const navClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
  marginInline: "auto",
  maxWidth: "7xl",
  minHeight: 14,
  paddingInline: 4,
  width: "full",
});

const brandClass = css.class({
  borderRadius: "sm",
  color: "$tone-950",
  fontSize: "base",
  fontWeight: "bold",
  letterSpacing: "tight",
  paddingBlock: 1,
  paddingInline: 1.5,
  textDecoration: "none",
  transition: "colors",
  _hover: {
    color: "$accent-600",
  },
  _dark: {
    color: "$white",
    _hover: {
      color: "$accent-400",
    },
  },
});

const desktopNavLinksClass = css.class({
  alignItems: "center",
  display: "none",
  flexWrap: "wrap",
  gap: 1,
  md: {
    display: "inline-flex",
  },
});

const desktopActionsClass = css.class({
  alignItems: "center",
  display: "none",
  gap: 1.5,
  md: {
    display: "flex",
  },
});

const mobileControlsClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 1.5,
  md: {
    display: "none",
  },
});

const linkResetClass = css.class({
  textDecoration: "none",
});

const navLinkClass = css.class({
  alignItems: "center",
  borderRadius: "sm",
  color: "$tone-700",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  gap: 1.5,
  paddingBlock: 1,
  paddingInline: 2,
  textDecoration: "none",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$tone-950",
  },
  _focusVisible: {
    outlineColor: "$accent-500/50",
    outlineStyle: "solid",
    outlineWidth: "2px",
  },
  _dark: {
    color: "$tone-300",
    _hover: {
      backgroundColor: "$tone-800",
      color: "$white",
    },
  },
});

const activeNavLinkClass = css.class({
  backgroundColor: "$accent-50",
  color: "$accent-700",
  _dark: {
    backgroundColor: "$accent-950",
    color: "$accent-300",
  },
});

const unreadBadgeClass = css.class({
  alignItems: "center",
  backgroundColor: "$danger-600",
  borderRadius: "full",
  color: "$white",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "bold",
  height: "1rem",
  justifyContent: "center",
  lineHeight: "none",
  minWidth: "1rem",
  paddingInline: 1,
});

const leftGroupClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 3,
});

const mainClass = css.class({
  display: "flex",
  flex: "1",
  flexDirection: "column",
  width: "full",
});

const suspendedNoticeWrapperClass = css.class({
  marginInline: "auto",
  maxWidth: "7xl",
  paddingInline: 4,
  paddingTop: 4,
  width: "full",
});

const suspendedOutputClass = css.class({
  backgroundColor: "$warning-50",
  borderColor: "$warning-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$warning-900",
  display: "block",
  fontSize: "sm",
  paddingBlock: 3,
  paddingInline: 4,
  _dark: {
    backgroundColor: "$warning-950/40",
    borderColor: "$warning-900",
    color: "$warning-200",
  },
});

const suspendedTitleClass = css.class({
  fontWeight: "semibold",
});

const suspendedReasonClass = css.class({
  marginTop: 1,
});

const progressBarClass = css.class({
  backgroundColor: "$accent-600",
  height: "2px",
  left: 0,
  position: "fixed",
  top: 0,
  transitionDuration: "150ms",
  transitionProperty: "opacity",
  width: "full",
  zIndex: "50",
  _dark: {
    backgroundColor: "$accent-400",
  },
});

const progressHiddenClass = css.class({
  opacity: 0,
  pointerEvents: "none",
});

const mobileDrawerClass = css.class({
  backgroundColor: "$white",
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 1,
  padding: 4,
  md: {
    display: "none",
  },
  _dark: {
    backgroundColor: "$tone-950",
    borderBottomColor: "$tone-800",
  },
});

const mobileSeparatorClass = css.class({
  borderTopColor: "$tone-200",
  borderTopStyle: "solid",
  borderTopWidth: "1px",
  marginBlock: 2,
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const mobileThemeRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
  paddingTop: 1,
});

const mobileMenuId = "mobile-menu";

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

const unreadCountMachine = valueMachine({
  events: {
    Reset: {},
  },
  initial: 0,
  name: "root-unread-notifications",
  on: {
    Reset: () => 0,
  },
  schema: Schema.Int,
  task: {
    run: () =>
      fetchNotifications({}).pipe(
        Effect.map((rows) =>
          Array.isArray(rows)
            ? rows.filter((row) => row.readAt === null).length
            : 0,
        ),
        Effect.catch(() => Effect.succeed(0)),
      ),
    success: Schema.Int,
  },
});

export const RootLayout = (match: {
  readonly context: () => typeof UserSessionContextSchema.Type;
}) =>
  Effect.gen(function* () {
    const router = yield* Router;
    const toaster = yield* ToasterService;
    const colorMode = yield* ColorModeService;
    const menu = yield* useMachine(menuToggleMachine);
    const unread = yield* useMachine(unreadCountMachine);
    const shortcutsView = yield* GlobalShortcuts();
    const pending = router.pending;

    const user = () => match.context().user;
    const capabilities = () => match.context().capabilities;
    const pathname = () => router.location().pathname;

    const unreadCount = () => unread.result() ?? unread.value();

    watch(() => {
      if (user() !== null && globalThis.window !== undefined) {
        unread.run();
      } else {
        unread.send.Reset();
      }
    });

    watch(() => {
      if (!menu.value() || globalThis.window === undefined) {
        return;
      }
      globalThis.window.requestAnimationFrame(() => {
        globalThis.document
          .getElementById(mobileMenuId)
          ?.querySelector<HTMLElement>("a[href]")
          ?.focus();
      });
    });

    if (globalThis.window !== undefined) {
      const closeMenuOnEscape = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !menu.value()) {
          return;
        }
        menu.send.Close();
        globalThis.document
          .querySelector<HTMLElement>(`[aria-controls="${mobileMenuId}"]`)
          ?.focus();
      };
      globalThis.window.addEventListener("keydown", closeMenuOnEscape);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          globalThis.window.removeEventListener("keydown", closeMenuOnEscape);
        }),
      );
    }

    const isStaff = () =>
      hasPermission({
        capabilities: capabilities(),
        permission: "moderation:view",
      });
    const canUpload = () =>
      user() === null ||
      hasPermission({
        capabilities: capabilities(),
        permission: "posts:create",
      });

    const isActive = (prefix: string): boolean => {
      const current = pathname();
      if (prefix === "/") {
        return current === "/";
      }
      return current === prefix || current.startsWith(`${prefix}/`);
    };

    const redirectSearch = () => {
      const current = pathname();
      if (current === "/" || current === "/login" || current === "/signup") {
        return {};
      }
      return { redirect: current };
    };

    const handleSignOut = () => {
      menu.send.Close();
      const showSignOutError = () => {
        toaster.push({
          description: "Please try again.",
          kind: "error",
          title: "Could not sign out",
        });
      };
      void authClient.signOut().then((result) => {
        if (result.error !== null) {
          showSignOutError();
          return;
        }
        toaster.push({ kind: "info", title: "Signed out" });
        if (globalThis.window !== undefined) {
          globalThis.window.location.assign("/");
        }
      }, showSignOutError);
    };

    const handleSkipClick = () => {
      if (globalThis.document !== undefined) {
        globalThis.document.getElementById("main-content")?.focus();
      }
    };

    return (
      <div class={shellClass}>
        <div
          aria-busy={() => (pending() ? "true" : "false")}
          aria-hidden={() => (pending() ? undefined : "true")}
          aria-label="Loading next page"
          class={[progressBarClass, () => !pending() && progressHiddenClass]}
          role="progressbar"
        />
        <a class={skipLinkClass} href="#main-content" onClick={handleSkipClick}>
          Skip to content
        </a>
        <header class={headerClass}>
          <nav aria-label="Main" class={navClass}>
            <div class={leftGroupClass}>
              <Link class={brandClass} to={indexRoute}>
                ViteSakuga
              </Link>
              <div class={desktopNavLinksClass}>
                <Link class={linkResetClass} to={postsRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/posts") && activeNavLinkClass,
                    ]}
                  >
                    Posts
                  </span>
                </Link>
                <Link class={linkResetClass} to={playlistsRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/playlists") && activeNavLinkClass,
                    ]}
                  >
                    Playlists
                  </span>
                </Link>
                <Link class={linkResetClass} to={usersRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/users") && activeNavLinkClass,
                    ]}
                  >
                    Users
                  </span>
                </Link>
                <Link class={linkResetClass} to={randomRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/random") && activeNavLinkClass,
                    ]}
                  >
                    Random
                  </span>
                </Link>
                {Show({
                  children: () => (
                    <Link class={linkResetClass} to={uploadRoute}>
                      <span
                        class={[
                          navLinkClass,
                          () => isActive("/upload") && activeNavLinkClass,
                        ]}
                      >
                        Upload
                      </span>
                    </Link>
                  ),
                  when: canUpload,
                })}
                <Link class={linkResetClass} to={convertRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/convert") && activeNavLinkClass,
                    ]}
                  >
                    Convert
                  </span>
                </Link>
                <Link class={linkResetClass} to={wikiIndexRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/wiki") && activeNavLinkClass,
                    ]}
                  >
                    Wiki
                  </span>
                </Link>
                <Link class={linkResetClass} to={newsIndexRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/news") && activeNavLinkClass,
                    ]}
                  >
                    News
                  </span>
                </Link>
                <Link class={linkResetClass} to={helpRoute}>
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/help") && activeNavLinkClass,
                    ]}
                  >
                    Help
                  </span>
                </Link>
              </div>
            </div>

            <div class={desktopActionsClass}>
              {Show({
                children: () => (
                  <>
                    <Link class={linkResetClass} to={accountPlaylistsRoute}>
                      <span
                        class={[
                          navLinkClass,
                          () =>
                            isActive("/account/playlists") &&
                            activeNavLinkClass,
                        ]}
                      >
                        My Playlists
                      </span>
                    </Link>
                    <Link class={linkResetClass} to={notificationsRoute}>
                      <span
                        class={[
                          navLinkClass,
                          () =>
                            isActive("/notifications") && activeNavLinkClass,
                        ]}
                      >
                        Inbox
                        {Show({
                          children: () => (
                            <span class={unreadBadgeClass}>
                              {() =>
                                unreadCount() > 9 ? "9+" : String(unreadCount())
                              }
                            </span>
                          ),
                          when: () => unreadCount() > 0,
                        })}
                      </span>
                    </Link>
                    <Link class={linkResetClass} to={accountRoute}>
                      <span
                        class={[
                          navLinkClass,
                          () => pathname() === "/account" && activeNavLinkClass,
                        ]}
                      >
                        {() => user()?.name ?? "Account"}
                      </span>
                    </Link>
                    {Show({
                      children: () => (
                        <Link class={linkResetClass} to={adminRoute}>
                          <span
                            class={[
                              navLinkClass,
                              () => isActive("/admin") && activeNavLinkClass,
                            ]}
                          >
                            Admin
                          </span>
                        </Link>
                      ),
                      when: isStaff,
                    })}
                    <Button onClick={handleSignOut} size="xs" variant="outline">
                      Sign Out
                    </Button>
                  </>
                ),
                fallback: (
                  <>
                    <Link
                      class={linkResetClass}
                      search={redirectSearch}
                      to={loginRoute}
                    >
                      <span
                        class={[
                          navLinkClass,
                          () => isActive("/login") && activeNavLinkClass,
                        ]}
                      >
                        Login
                      </span>
                    </Link>
                    <Link
                      class={linkResetClass}
                      search={redirectSearch}
                      to={signupRoute}
                    >
                      <span
                        class={[
                          navLinkClass,
                          () => isActive("/signup") && activeNavLinkClass,
                        ]}
                      >
                        Sign Up
                      </span>
                    </Link>
                  </>
                ),
                when: () => user() !== null,
              })}

              <IconButton
                aria-label="Toggle color mode"
                onClick={colorMode.cycle}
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
            </div>

            <div class={mobileControlsClass}>
              <IconButton
                aria-label="Toggle color mode"
                onClick={colorMode.cycle}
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

              <IconButton
                aria-controls={mobileMenuId}
                aria-expanded={menu.value}
                aria-label="Menu"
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
              <div class={mobileDrawerClass} id={mobileMenuId}>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={postsRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/posts") && activeNavLinkClass,
                    ]}
                  >
                    Posts
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={playlistsRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/playlists") && activeNavLinkClass,
                    ]}
                  >
                    Playlists
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={usersRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/users") && activeNavLinkClass,
                    ]}
                  >
                    Users
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={randomRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/random") && activeNavLinkClass,
                    ]}
                  >
                    Random
                  </span>
                </Link>
                {Show({
                  children: () => (
                    <Link
                      class={linkResetClass}
                      onClick={() => menu.send.Close()}
                      to={uploadRoute}
                    >
                      <span
                        class={[
                          navLinkClass,
                          () => isActive("/upload") && activeNavLinkClass,
                        ]}
                      >
                        Upload
                      </span>
                    </Link>
                  ),
                  when: canUpload,
                })}
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={convertRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/convert") && activeNavLinkClass,
                    ]}
                  >
                    Convert
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={wikiIndexRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/wiki") && activeNavLinkClass,
                    ]}
                  >
                    Wiki
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={newsIndexRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/news") && activeNavLinkClass,
                    ]}
                  >
                    News
                  </span>
                </Link>
                <Link
                  class={linkResetClass}
                  onClick={() => menu.send.Close()}
                  to={helpRoute}
                >
                  <span
                    class={[
                      navLinkClass,
                      () => isActive("/help") && activeNavLinkClass,
                    ]}
                  >
                    Help
                  </span>
                </Link>

                <div class={mobileSeparatorClass} />

                {Show({
                  children: () => (
                    <>
                      <Link
                        class={linkResetClass}
                        onClick={() => menu.send.Close()}
                        to={accountRoute}
                      >
                        <span
                          class={[
                            navLinkClass,
                            () =>
                              pathname() === "/account" && activeNavLinkClass,
                          ]}
                        >
                          {() => user()?.name ?? "Account"}
                        </span>
                      </Link>
                      <Link
                        class={linkResetClass}
                        onClick={() => menu.send.Close()}
                        to={accountPlaylistsRoute}
                      >
                        <span
                          class={[
                            navLinkClass,
                            () =>
                              isActive("/account/playlists") &&
                              activeNavLinkClass,
                          ]}
                        >
                          My Playlists
                        </span>
                      </Link>
                      <Link
                        class={linkResetClass}
                        onClick={() => menu.send.Close()}
                        to={notificationsRoute}
                      >
                        <span
                          class={[
                            navLinkClass,
                            () =>
                              isActive("/notifications") && activeNavLinkClass,
                          ]}
                        >
                          Inbox
                          {Show({
                            children: () => (
                              <span class={unreadBadgeClass}>
                                {() =>
                                  unreadCount() > 9
                                    ? "9+"
                                    : String(unreadCount())
                                }
                              </span>
                            ),
                            when: () => unreadCount() > 0,
                          })}
                        </span>
                      </Link>
                      {Show({
                        children: () => (
                          <Link
                            class={linkResetClass}
                            onClick={() => menu.send.Close()}
                            to={adminRoute}
                          >
                            <span
                              class={[
                                navLinkClass,
                                () => isActive("/admin") && activeNavLinkClass,
                              ]}
                            >
                              Admin
                            </span>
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
                    </>
                  ),
                  fallback: (
                    <>
                      <Link
                        class={linkResetClass}
                        onClick={() => menu.send.Close()}
                        search={redirectSearch}
                        to={loginRoute}
                      >
                        <span
                          class={[
                            navLinkClass,
                            () => isActive("/login") && activeNavLinkClass,
                          ]}
                        >
                          Login
                        </span>
                      </Link>
                      <Link
                        class={linkResetClass}
                        onClick={() => menu.send.Close()}
                        search={redirectSearch}
                        to={signupRoute}
                      >
                        <span
                          class={[
                            navLinkClass,
                            () => isActive("/signup") && activeNavLinkClass,
                          ]}
                        >
                          Sign Up
                        </span>
                      </Link>
                    </>
                  ),
                  when: () => user() !== null,
                })}

                <div class={mobileSeparatorClass} />

                <div class={mobileThemeRowClass}>
                  {COLOR_MODE_OPTIONS.map((option) => (
                    <Button
                      onClick={() => colorMode.setPreference(option.value)}
                      size="xs"
                      variant={
                        colorMode.preference() === option.value
                          ? "solid"
                          : "outline"
                      }
                    >
                      {() =>
                        colorMode.preference() === option.value ? (
                          <IconCheck size={12} />
                        ) : null
                      }
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
            ),
            when: menu.value,
          })}
        </header>

        <main class={mainClass} id="main-content" tabindex={-1}>
          {Show({
            children: () => (
              <div class={suspendedNoticeWrapperClass}>
                <output
                  aria-label="Account suspension"
                  class={suspendedOutputClass}
                >
                  <p class={suspendedTitleClass}>
                    Your account is suspended. Content changes are disabled.
                  </p>
                  {Show({
                    children: (reason) => (
                      <p class={suspendedReasonClass}>
                        {() => `Reason: ${reason()}`}
                      </p>
                    ),
                    when: () => capabilities().suspensionReason,
                  })}
                </output>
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

        {shortcutsView}

        <ToasterView
          items={toaster.items}
          onDismiss={(id) => toaster.dismiss(id)}
        />
      </div>
    );
  });
