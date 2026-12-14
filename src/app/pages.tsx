/** @jsxImportSource @sigil/jsx */
import { Route } from "sigil/router";

import { RootLayout } from "./root-layout";
import {
  accountLikedRoute,
  accountPlaylistDetailRoute,
  accountPlaylistsRoute,
  accountRoute,
  adminIndexRoute,
  adminPromotionsRoute,
  adminReportsRoute,
  adminRolesRoute,
  adminRoute,
  adminStorageRoute,
  adminSuggestionsRoute,
  convertRoute,
  helpRoute,
  indexRoute,
  loginRoute,
  newsArticleRoute,
  newsIndexRoute,
  notificationsRoute,
  playlistsRoute,
  postDetailRoute,
  postsRoute,
  postsTagRoute,
  randomRoute,
  rootRoute,
  seriesRoute,
  signupRoute,
  twoFactorRoute,
  uploadRoute,
  userIndexRoute,
  userPlaylistDetailRoute,
  userPlaylistsRoute,
  userRoute,
  usersRoute,
  wikiArticleRoute,
  wikiIndexRoute,
} from "./route-defs";

export const pages = [
  Route.page(rootRoute, RootLayout),
  Route.page(
    indexRoute,
    Route.lazy(() => import("src/pages/HomePage")),
  ),
  Route.page(
    postsRoute,
    Route.lazy(() => import("src/pages/PostsPage")),
  ),
  Route.page(
    postDetailRoute,
    Route.lazy(() => import("src/pages/PostDetailPage")),
  ),
  Route.page(
    postsTagRoute,
    Route.lazy(() => import("src/pages/TagPostsPage")),
  ),
  Route.page(
    seriesRoute,
    Route.lazy(() => import("src/pages/SeriesPage")),
  ),
  Route.page(randomRoute, () => <p>Finding a random post...</p>),
  Route.page(
    loginRoute,
    Route.lazy(() => import("src/pages/LoginPage")),
  ),
  Route.page(
    signupRoute,
    Route.lazy(() => import("src/pages/SignupPage")),
  ),
  Route.page(
    twoFactorRoute,
    Route.lazy(() => import("src/pages/TwoFactorPage")),
  ),
  Route.page(
    accountRoute,
    Route.lazy(() => import("src/pages/AccountPage")),
  ),
  Route.page(
    accountPlaylistsRoute,
    Route.lazy(() => import("src/pages/AccountPlaylistsPage")),
  ),
  Route.page(
    accountLikedRoute,
    Route.lazy(() => import("src/pages/LikedPostsPage")),
  ),
  Route.page(
    accountPlaylistDetailRoute,
    Route.lazy(() => import("src/pages/ManagePlaylistPage")),
  ),
  Route.page(
    playlistsRoute,
    Route.lazy(() => import("src/pages/PublicPlaylistsPage")),
  ),
  Route.page(
    usersRoute,
    Route.lazy(() => import("src/pages/UsersPage")),
  ),
  Route.page(
    userRoute,
    Route.lazy(() => import("src/pages/UserLayoutPage")),
  ),
  Route.page(
    userIndexRoute,
    Route.lazy(() => import("src/pages/UserPostsPage")),
  ),
  Route.page(
    userPlaylistsRoute,
    Route.lazy(() => import("src/pages/UserPlaylistsPage")),
  ),
  Route.page(
    userPlaylistDetailRoute,
    Route.lazy(() => import("src/pages/UserPlaylistDetailPage")),
  ),
  Route.page(
    adminRoute,
    Route.lazy(() => import("src/pages/AdminLayoutPage")),
  ),
  Route.page(adminIndexRoute, () => <p>Redirecting...</p>),
  Route.page(
    adminPromotionsRoute,
    Route.lazy(() => import("src/pages/AdminPromotionsPage")),
  ),
  Route.page(
    adminReportsRoute,
    Route.lazy(() => import("src/pages/AdminReportsPage")),
  ),
  Route.page(
    adminRolesRoute,
    Route.lazy(() => import("src/pages/AdminRolesPage")),
  ),
  Route.page(
    adminStorageRoute,
    Route.lazy(() => import("src/pages/AdminStoragePage")),
  ),
  Route.page(
    adminSuggestionsRoute,
    Route.lazy(() => import("src/pages/AdminSuggestionsPage")),
  ),
  Route.page(
    wikiIndexRoute,
    Route.lazy(() => import("src/pages/WikiIndexPage")),
  ),
  Route.page(
    wikiArticleRoute,
    Route.lazy(() => import("src/pages/WikiArticlePage")),
  ),
  Route.page(
    newsIndexRoute,
    Route.lazy(() => import("src/pages/NewsIndexPage")),
  ),
  Route.page(
    newsArticleRoute,
    Route.lazy(() => import("src/pages/NewsArticlePage")),
  ),
  Route.page(
    helpRoute,
    Route.lazy(() => import("src/pages/HelpPage")),
  ),
  Route.page(
    notificationsRoute,
    Route.lazy(() => import("src/pages/NotificationsPage")),
  ),
  Route.page(
    uploadRoute,
    Route.lazy(() => import("src/pages/UploadPage")),
  ),
  Route.page(
    convertRoute,
    Route.lazy(() => import("src/pages/ConvertPage")),
  ),
] as const;
