import { ClientOnly } from "@ark-ui/react";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import { PacerDevtoolsPanel } from "@tanstack/react-pacer-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type * as React from "react";
import { LuCheck, LuMenu } from "react-icons/lu";
import { SuspendedAccountNotice } from "src/components/auth/SuspendedAccountNotice";
import { DefaultCatchBoundary } from "src/components/DefaultCatchBoundary";
import { GlobalShortcuts } from "src/components/GlobalShortcuts";
import { NotFound } from "src/components/NotFound";
import { SkipToContentLink } from "src/components/SkipToContentLink";
import { Button, IconButton } from "src/components/ui/button";
import {
  COLOR_MODE_OPTIONS,
  ColorModeButton,
  useColorMode,
} from "src/components/ui/color-mode";
import { Box, Center } from "src/components/ui/layout";
import { Menu } from "src/components/ui/overlay";
import { Provider } from "src/components/ui/provider";
import { Toaster } from "src/components/ui/toaster";
import { useSignOut } from "src/lib/auth/auth.hooks";
import { getUserSessionContext } from "src/lib/auth/auth.middleware";
import { hasPermission } from "src/lib/auth/capabilities";
import type { UserCapabilities } from "src/lib/auth/capabilities";
import { CapabilitiesProvider } from "src/lib/auth/capabilities.context";
import authClient from "src/lib/auth/client";
import { AuthClientContext } from "src/lib/auth/client-context";
import { useUnreadNotificationCount } from "src/lib/notifications/notifications.hooks";
import { ServerFnsProvider } from "src/lib/server-fns.context";
import { defaultServerFns } from "src/lib/server-fns.defaults";
import { usersKeys } from "src/lib/users/users.queries";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import { srOnlyClass } from "src/styles/primitives";
import { seo } from "src/utils/seo";

import appCss from "src/styles/app.css?url";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  user: Awaited<ReturnType<typeof getUserSessionContext>>["user"];
  capabilities: UserCapabilities;
}>()({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.query({
      queryFn: async ({ signal }) => getUserSessionContext({ signal }),
      queryKey: usersKeys.userInfo,
      staleTime: 60 * 60 * 1000,
    });
    return session;
  },
  component: RootComponent,
  errorComponent: (props) => (
    <RootDocument>
      <DefaultCatchBoundary {...props} />
    </RootDocument>
  ),
  head: () => ({
    links: [
      { href: appCss, rel: "stylesheet" },
      {
        href: "/apple-touch-icon.png",
        rel: "apple-touch-icon",
        sizes: "180x180",
      },
      {
        href: "/favicon-32x32.png",
        rel: "icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        href: "/favicon-16x16.png",
        rel: "icon",
        sizes: "16x16",
        type: "image/png",
      },
      { href: "/favicon.ico", rel: "icon" },
      { href: "/site.webmanifest", rel: "manifest" },
    ],
    scripts: [],
    meta: [
      {
        charSet: "utf8",
      },
      {
        content: "width=device-width, initial-scale=1",
        name: "viewport",
      },
      {
        content: "#ffffff",
        media: "(prefers-color-scheme: light)",
        name: "theme-color",
      },
      {
        content: "#0a0a0a",
        media: "(prefers-color-scheme: dark)",
        name: "theme-color",
      },
      ...seo({
        description:
          "An animation reference archive for browsing and sharing sakuga.",
        image: "/android-chrome-512x512.png",
        title: "ViteSakuga",
      }),
    ],
  }),
  notFoundComponent: () => <NotFound />,
});

const navLinkClass = css.class({
  borderRadius: "sm",
  paddingInline: 2,
  paddingBlock: 1,
  fontSize: "sm",
  fontWeight: "medium",
  color: "$tone-700",
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-100",
    color: "$tone-950",
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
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

const primaryNavLinkClass = css.class({
  display: "inline-flex",
  whiteSpace: "nowrap",
});

const secondaryNavLinkClass = css.class({
  display: "none",
  whiteSpace: "nowrap",
  md: {
    display: "inline-flex",
  },
});

const notificationsNavLinkClass = css.class({
  position: "relative",
  display: "none",
  alignItems: "center",
  gap: 1,
  whiteSpace: "nowrap",
  md: {
    display: "inline-flex",
  },
});

const menuItemLabelClass = css.class({
  flex: "1 1 0%",
});

const headerClass = css.class({
  position: "sticky",
  top: 0,
  zIndex: "10",
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderBottomColor: "$tone-200",
  backgroundColor: "$white/95",
  backdropFilter: "blur(8px)",
  _dark: {
    borderBottomColor: "$tone-800",
    backgroundColor: "$tone-950/95",
  },
});

const navBarClass = css.class({
  minHeight: 14,
  flexWrap: "wrap",
  paddingInline: 3,
});

const nowrapClass = css.class({
  whiteSpace: "nowrap",
});

const mainClass = css.class({
  minHeight: "calc(100dvh - 4rem)",
});

const suspendedNoticeWrapperClass = css.class({
  marginInline: "auto",
  maxWidth: "7xl",
  paddingInline: 3,
  paddingTop: 3,
});

/**
 * Header inbox link with an unread badge. Polls lightly only while the
 * session exists; signed-out visitors never mount the query.
 */
function NotificationsLink() {
  const unread = useUnreadNotificationCount();

  return (
    <Link
      activeProps={{
        className: cx(
          navLinkClass,
          notificationsNavLinkClass,
          activeNavLinkClass,
        ),
      }}
      inactiveProps={{
        className: cx(navLinkClass, notificationsNavLinkClass),
      }}
      to="/notifications"
    >
      Inbox
      {unread > 0 && (
        <Box
          alignItems="center"
          bg="red.500"
          borderRadius="full"
          color="white"
          display="inline-flex"
          fontSize="xs"
          justifyContent="center"
          minW={4}
          px={1}
        >
          {unread > 9 ? "9+" : unread}
        </Box>
      )}
    </Link>
  );
}

function ThemeMenuItems() {
  const { theme, setColorMode } = useColorMode();
  return (
    <>
      {COLOR_MODE_OPTIONS.map(({ value, label, icon }) => (
        <Menu.Item
          key={value}
          onClick={() => setColorMode(value)}
          value={`theme-${value}`}
        >
          {icon}
          <span className={menuItemLabelClass}>{label}</span>
          <ClientOnly>
            {theme === value && <LuCheck aria-hidden="true" />}
          </ClientOnly>
        </Menu.Item>
      ))}
    </>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const ctx = Route.useRouteContext();
  const signOut = useSignOut();
  const router = useRouter();
  const isStaff = hasPermission({
    capabilities: ctx.capabilities,
    permission: "moderation:view",
  });
  const showUploadLink =
    ctx.capabilities.actorId === null ||
    hasPermission({
      capabilities: ctx.capabilities,
      permission: "posts:create",
    });

  const currentPath = router.state.location.pathname;
  const authPaths = ["/login", "/signup"];
  const hasRedirect = currentPath !== "/" && !authPaths.includes(currentPath);
  const redirectSearch = hasRedirect
    ? ({ redirect: currentPath } as const)
    : {};

  const handleSignOut = () => {
    void signOut();
  };

  return (
    <CapabilitiesProvider capabilities={ctx.capabilities}>
      <html lang="en" suppressHydrationWarning>
        <head>
          <HeadContent />
        </head>
        <body>
          <Provider>
            <SkipToContentLink />
            <header className={headerClass}>
              <nav aria-label="Main">
                <Center className={navBarClass} gap={1} py={2}>
                  <Link
                    activeOptions={{ exact: true }}
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        primaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, primaryNavLinkClass),
                    }}
                    to="/"
                  >
                    Home
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/posts"
                  >
                    Posts
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/random"
                  >
                    Random post
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/users"
                  >
                    Users
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/playlists"
                  >
                    Playlists
                  </Link>{" "}
                  {ctx.user && (
                    <Link
                      activeProps={{
                        className: cx(
                          navLinkClass,
                          secondaryNavLinkClass,
                          activeNavLinkClass,
                        ),
                      }}
                      inactiveProps={{
                        className: cx(navLinkClass, secondaryNavLinkClass),
                      }}
                      to="/account/playlists"
                    >
                      My Playlists
                    </Link>
                  )}{" "}
                  {ctx.user && <NotificationsLink />}{" "}
                  {ctx.user && isStaff && (
                    <Link
                      activeProps={{
                        className: cx(
                          navLinkClass,
                          secondaryNavLinkClass,
                          activeNavLinkClass,
                        ),
                      }}
                      inactiveProps={{
                        className: cx(navLinkClass, secondaryNavLinkClass),
                      }}
                      to="/admin"
                    >
                      Admin
                    </Link>
                  )}{" "}
                  {showUploadLink && (
                    <Link
                      activeProps={{
                        className: cx(
                          navLinkClass,
                          secondaryNavLinkClass,
                          activeNavLinkClass,
                        ),
                      }}
                      inactiveProps={{
                        className: cx(navLinkClass, secondaryNavLinkClass),
                      }}
                      to="/upload"
                    >
                      Upload
                    </Link>
                  )}{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/convert"
                  >
                    Convert video
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/news"
                  >
                    News
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/wiki"
                  >
                    Wiki
                  </Link>{" "}
                  <Link
                    activeProps={{
                      className: cx(
                        navLinkClass,
                        secondaryNavLinkClass,
                        activeNavLinkClass,
                      ),
                    }}
                    inactiveProps={{
                      className: cx(navLinkClass, secondaryNavLinkClass),
                    }}
                    to="/help"
                  >
                    Help
                  </Link>{" "}
                  {import.meta.env.DEV && (
                    <Box display={{ base: "none", md: "block" }}>
                      <Menu.Root>
                        <Menu.Trigger asChild>
                          <Button
                            size="xs"
                            variant="ghost"
                            className={nowrapClass}
                          >
                            Dev Tools
                          </Button>
                        </Menu.Trigger>
                        <Menu.Positioner>
                          <Menu.Content>
                            <Menu.Item asChild value="otelite">
                              <a
                                href="http://localhost:4000"
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                Otelite
                              </a>
                            </Menu.Item>
                            <Menu.Item asChild value="signoz">
                              <a
                                href="http://localhost:8080"
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                SigNoz
                              </a>
                            </Menu.Item>
                          </Menu.Content>
                        </Menu.Positioner>
                      </Menu.Root>
                    </Box>
                  )}{" "}
                  <Box
                    alignItems="center"
                    display={{ base: "none", md: "flex" }}
                    gap={2}
                  >
                    {ctx.user ? (
                      <>
                        <Link
                          activeProps={{
                            className: cx(navLinkClass, activeNavLinkClass),
                          }}
                          inactiveProps={{ className: navLinkClass }}
                          to="/account"
                        >
                          Account
                        </Link>{" "}
                        <Button onClick={handleSignOut} size="xs">
                          Sign Out
                        </Button>
                      </>
                    ) : (
                      <>
                        <Link
                          className={navLinkClass}
                          search={redirectSearch}
                          to="/login"
                        >
                          Login
                        </Link>{" "}
                        <Link
                          className={navLinkClass}
                          search={redirectSearch}
                          to="/signup"
                        >
                          Sign Up
                        </Link>
                      </>
                    )}
                    <ColorModeButton />
                  </Box>
                  <Box display={{ base: "flex", md: "none" }}>
                    <Menu.Root>
                      <Menu.Trigger asChild>
                        <IconButton aria-label="Menu" size="sm" variant="ghost">
                          <LuMenu />
                        </IconButton>
                      </Menu.Trigger>
                      <Menu.Positioner>
                        <Menu.Content>
                          <Menu.Item asChild value="home">
                            <Link to="/">Home</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="posts">
                            <Link to="/posts">Posts</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="random">
                            <Link to="/random">Random post</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="users">
                            <Link to="/users">Users</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="playlists">
                            <Link to="/playlists">Playlists</Link>
                          </Menu.Item>
                          {showUploadLink && (
                            <Menu.Item asChild value="upload">
                              <Link to="/upload">Upload</Link>
                            </Menu.Item>
                          )}
                          <Menu.Item asChild value="convert">
                            <Link to="/convert">Convert video</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="news">
                            <Link to="/news">News</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="wiki">
                            <Link to="/wiki">Wiki</Link>
                          </Menu.Item>
                          <Menu.Item asChild value="help">
                            <Link to="/help">Help</Link>
                          </Menu.Item>
                          <Menu.Separator />
                          {ctx.user ? (
                            <>
                              <Menu.Item asChild value="account">
                                <Link to="/account">Account</Link>
                              </Menu.Item>
                              <Menu.Item asChild value="my-playlists">
                                <Link to="/account/playlists">
                                  My Playlists
                                </Link>
                              </Menu.Item>
                              <Menu.Item asChild value="notifications">
                                <Link to="/notifications">Inbox</Link>
                              </Menu.Item>
                              {isStaff && (
                                <Menu.Item asChild value="admin">
                                  <Link to="/admin">Admin</Link>
                                </Menu.Item>
                              )}
                              <Menu.Item
                                onClick={handleSignOut}
                                value="signout"
                              >
                                Sign Out
                              </Menu.Item>
                            </>
                          ) : (
                            <>
                              <Menu.Item asChild value="login">
                                <Link search={redirectSearch} to="/login">
                                  Login
                                </Link>
                              </Menu.Item>
                              <Menu.Item asChild value="signup">
                                <Link search={redirectSearch} to="/signup">
                                  Sign Up
                                </Link>
                              </Menu.Item>
                            </>
                          )}
                          <Menu.Separator />
                          <ThemeMenuItems />
                          {import.meta.env.DEV && (
                            <>
                              <Menu.Separator />
                              <Menu.Item asChild value="otelite">
                                <a
                                  href="http://localhost:4000"
                                  rel="noopener noreferrer"
                                  target="_blank"
                                >
                                  Otelite
                                </a>
                              </Menu.Item>
                              <Menu.Item asChild value="signoz">
                                <a
                                  href="http://localhost:8080"
                                  rel="noopener noreferrer"
                                  target="_blank"
                                >
                                  SigNoz
                                </a>
                              </Menu.Item>
                            </>
                          )}
                        </Menu.Content>
                      </Menu.Positioner>
                    </Menu.Root>
                  </Box>
                </Center>
              </nav>
            </header>
            <main className={mainClass} id="main-content" tabIndex={-1}>
              <div className={suspendedNoticeWrapperClass}>
                <SuspendedAccountNotice />
              </div>
              {children}
            </main>
            <div
              aria-atomic="true"
              aria-live="polite"
              className={srOnlyClass}
              id="route-announcer"
            />
            <ClientOnly fallback={null}>
              <Toaster />
              {import.meta.env.DEV && (
                <TanStackDevtools
                  plugins={[
                    {
                      name: "TanStack Query",
                      render: <ReactQueryDevtoolsPanel />,
                    },
                    {
                      name: "TanStack Router",
                      render: <TanStackRouterDevtoolsPanel />,
                    },
                    {
                      name: "TanStack Form",
                      render: <FormDevtoolsPanel />,
                    },
                    {
                      name: "TanStack Pacer",
                      render: <PacerDevtoolsPanel />,
                    },
                  ]}
                />
              )}
            </ClientOnly>
            <Scripts />
          </Provider>
        </body>
      </html>
    </CapabilitiesProvider>
  );
}

function RootComponent() {
  return (
    <HotkeysProvider>
      <GlobalShortcuts />
      <AuthClientContext.Provider value={authClient}>
        <ServerFnsProvider value={defaultServerFns}>
          <RootDocument>
            <Outlet />
          </RootDocument>
        </ServerFnsProvider>
      </AuthClientContext.Provider>
    </HotkeysProvider>
  );
}
