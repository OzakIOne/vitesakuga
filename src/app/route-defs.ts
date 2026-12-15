import { Effect, Schema } from "effect";
import { Route } from "sigil/router";
import {
  AccountSecuritySchema,
  getAccountSecurity,
  getUserSessionContext,
} from "src/lib/api/auth";
import { key } from "src/lib/api/keys";
import {
  fetchNotifications,
  NotificationsResultSchema,
} from "src/lib/api/notifications";
import {
  fetchPlaylistDetail,
  fetchPublicPlaylists,
  fetchUserPlaylists,
  PlaylistDetailResultSchema,
  PublicPlaylistsResultSchema,
  UserPlaylistsResultSchema,
} from "src/lib/api/playlists";
import {
  fetchPostDetail,
  fetchRandomPostId,
  fetchSeriesHub,
  PostDetailResultSchema,
  PostsSearchResultSchema,
  searchPosts,
  SeriesHubResultSchema,
} from "src/lib/api/posts";
import {
  fetchSavedSearches,
  SavedSearchListSchema,
} from "src/lib/api/saved-searches";
import {
  getAllPopularTags,
  getAllTags,
  getTagFollowState,
  PopularTagListSchema,
  TagFollowStateSchema,
  TagListSchema,
} from "src/lib/api/tags";
import {
  ContributorProfileSchema,
  fetchContributorProfile,
  fetchUserPosts,
  fetchUsers,
  UserPostsResultSchema,
  UsersListSchema,
} from "src/lib/api/users";
import { fetchLikedPosts, LikedPostsResultSchema } from "src/lib/api/votes";
import { hasPermission } from "src/lib/auth/capabilities";
import { PlaylistId } from "src/lib/ids";
import { newsPosts } from "src/lib/news/news";
import { PageNumberSchema } from "src/lib/pagination/pagination.schema";
import { findWikiArticle } from "src/lib/wiki/wiki";

const DateRangeSchema = Schema.Literals(["all", "today", "week", "month"]);
const SortBySchema = Schema.Literals(["newest", "oldest"]);
const DiscoveryViewSchema = Schema.Literals([
  "chronological",
  "trending",
  "most-liked",
  "followed-tags",
  "under-seen",
  "random-study",
]);

const postSearchParams = {
  dateRange: Route.withDefault(DateRangeSchema, "all"),
  q: Route.withDefault(Schema.String, ""),
  randomSeed: Route.withDefault(Schema.Int, 0),
  seriesTitle: Route.withDefault(Schema.String, ""),
  sortBy: Route.withDefault(SortBySchema, "newest"),
  tags: Route.withDefault(Schema.String, ""),
  view: Route.withDefault(DiscoveryViewSchema, "chronological"),
};

const pageSearchParams = {
  page: Route.withDefault(Schema.Int, 1),
};

const postsSearchParams = {
  ...postSearchParams,
  page: Route.withDefault(PageNumberSchema, 0),
};

const parseTagList = (raw: string): ReadonlyArray<string> =>
  raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const toPlaylistId = (id: number) => Schema.decodeSync(PlaylistId)(id);

export const rootRoute = Route.root({
  beforeLoad: Effect.fnUntraced(function* () {
    return yield* getUserSessionContext({});
  }),
  meta: () => ({ title: "ViteSakuga" }),
});

const HomeDataSchema = Schema.Struct({
  allTags: TagListSchema,
  popularTags: PopularTagListSchema,
  savedSearches: SavedSearchListSchema,
});

export const indexRoute = Route.make(rootRoute, {
  loader: Effect.fnUntraced(function* ({ context }) {
    const [popularTags, allTags, savedSearches] = yield* Effect.all(
      [
        getAllPopularTags({}),
        getAllTags({}),
        context.user !== null
          ? fetchSavedSearches({}).pipe(
              Effect.catch(() => Effect.succeed([] as const)),
            )
          : Effect.succeed([] as const),
      ],
      { concurrency: "unbounded" },
    );
    return { allTags, popularTags, savedSearches };
  }),
  meta: () => ({ title: "ViteSakuga — Animation reference archive" }),
  path: "/",
  reactivityKeys: () => [key("tags"), key("savedSearches")],
  schema: HomeDataSchema,
  search: {
    q: Route.withDefault(Schema.String, ""),
  },
});

export const postsRoute = Route.make(rootRoute, {
  search: postsSearchParams,
  loaderDeps: ({ search }) => ({
    dateRange: search.dateRange,
    q: search.q,
    randomSeed: search.randomSeed,
    seriesTitle: search.seriesTitle,
    sortBy: search.sortBy,
    tags: search.tags,
    view: search.view,
  }),
  loader: ({ deps, search }) => {
    const trimmedSeries = deps.seriesTitle.trim();
    const baseParams = {
      dateRange: deps.dateRange,
      page: search.page ?? 0,
      q: deps.q,
      randomSeed: deps.randomSeed,
      sortBy: deps.sortBy,
      tags: parseTagList(deps.tags),
      view: deps.view,
    };
    return searchPosts({
      includePopularTags: true,
      params:
        trimmedSeries.length > 0
          ? { ...baseParams, seriesTitle: trimmedSeries }
          : baseParams,
    });
  },
  meta: () => ({ title: "Browse Posts — ViteSakuga" }),
  path: "posts",
  reactivityKeys: () => [key("posts")],
  schema: PostsSearchResultSchema,
});

export const postDetailRoute = Route.make(rootRoute, {
  params: { postId: Schema.FiniteFromString },
  search: postSearchParams,
  loader: Effect.fnUntraced(function* ({ params }) {
    return yield* fetchPostDetail({ postId: params.postId }).pipe(
      Effect.catchIf(
        (error) =>
          error._tag === "AppServerError" && error.tag === "PostNotFoundError",
        () => Effect.fail(Route.notFound(`Post #${params.postId} not found`)),
      ),
    );
  }),
  meta: ({ data }) => ({
    title: data ? `${data.post.title} — ViteSakuga` : "Post — ViteSakuga",
  }),
  path: "posts/:postId",
  reactivityKeys: ({ params }) => [
    key("post", params.postId),
    key("comments", params.postId),
    key("votes", params.postId),
  ],
  schema: PostDetailResultSchema,
});

const TagPostsDataSchema = Schema.Struct({
  followState: TagFollowStateSchema,
  results: PostsSearchResultSchema,
});

export const postsTagRoute = Route.make(rootRoute, {
  params: { tag: Schema.String },
  search: postSearchParams,
  loaderDeps: ({ search }) => search,
  loader: Effect.fnUntraced(function* ({ deps, params }) {
    const extraTags = parseTagList(deps.tags);
    const mergedTags = Array.from(new Set([params.tag, ...extraTags]));
    const [results, followState] = yield* Effect.all(
      [
        searchPosts({
          includePopularTags: true,
          params: {
            dateRange: deps.dateRange,
            page: 0,
            q: deps.q,
            randomSeed: deps.randomSeed,
            sortBy: deps.sortBy,
            tags: mergedTags,
            view: deps.view,
          },
        }),
        getTagFollowState({ tagName: params.tag }),
      ],
      { concurrency: "unbounded" },
    );
    return { followState, results };
  }),
  meta: ({ params }) => ({ title: `#${params.tag} — ViteSakuga` }),
  path: "posts/tags/:tag",
  reactivityKeys: ({ params }) => [key("posts"), key("tagFollow", params.tag)],
  schema: TagPostsDataSchema,
});

export const seriesRoute = Route.make(rootRoute, {
  params: { seriesTitle: Schema.String },
  loader: ({ params }) => fetchSeriesHub({ seriesTitle: params.seriesTitle }),
  meta: ({ params }) => ({ title: `${params.seriesTitle} — ViteSakuga` }),
  path: "series/:seriesTitle",
  reactivityKeys: ({ params }) => [key("series", params.seriesTitle)],
  schema: SeriesHubResultSchema,
});

export const randomRoute = Route.make(rootRoute, {
  loader: Effect.fnUntraced(function* () {
    const id = yield* fetchRandomPostId({
      randomSeed: Math.floor(Math.random() * 1_000_000),
    });
    if (id === null) {
      return yield* Route.notFound("No posts available yet.");
    }
    return yield* Route.redirect(postDetailRoute, { params: { postId: id } });
  }),
  meta: () => ({ title: "Random — ViteSakuga" }),
  path: "random",
});

export const loginRoute = Route.make(rootRoute, {
  search: { redirect: Schema.optional(Schema.String) },
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user !== null) {
      return yield* Route.redirect(indexRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Sign in — ViteSakuga" }),
  path: "login",
});

export const signupRoute = Route.make(rootRoute, {
  search: { redirect: Schema.optional(Schema.String) },
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user !== null) {
      return yield* Route.redirect(indexRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Sign up — ViteSakuga" }),
  path: "signup",
});

export const twoFactorRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user !== null) {
      return yield* Route.redirect(indexRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Two-factor verification — ViteSakuga" }),
  path: "two-factor",
});

export const accountRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/account" },
      });
    }
    return { user: context.user };
  }),
  loader: () => getAccountSecurity({}),
  meta: () => ({ title: "Account — ViteSakuga" }),
  path: "account",
  reactivityKeys: () => [key("accountSecurity"), key("session")],
  schema: AccountSecuritySchema,
});

const AccountPlaylistsDataSchema = Schema.Struct({
  liked: LikedPostsResultSchema,
  playlists: UserPlaylistsResultSchema,
});

export const accountPlaylistsRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/account/playlists" },
      });
    }
    return { user: context.user };
  }),
  loader: Effect.fnUntraced(function* ({ context }) {
    const [playlists, liked] = yield* Effect.all(
      [
        fetchUserPlaylists({ userId: context.user.id }),
        fetchLikedPosts({ page: 0 }),
      ],
      { concurrency: "unbounded" },
    );
    return { liked, playlists };
  }),
  meta: () => ({ title: "My Playlists — ViteSakuga" }),
  path: "account/playlists",
  reactivityKeys: () => [key("playlists"), key("likedPosts")],
  schema: AccountPlaylistsDataSchema,
});

export const accountLikedRoute = Route.make(rootRoute, {
  search: pageSearchParams,
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/account/playlists/liked" },
      });
    }
    return { user: context.user };
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => fetchLikedPosts({ page: Math.max(0, deps.page - 1) }),
  meta: () => ({ title: "Liked Posts — ViteSakuga" }),
  path: "account/playlists/liked",
  reactivityKeys: () => [key("likedPosts")],
  schema: LikedPostsResultSchema,
});

export const accountPlaylistDetailRoute = Route.make(rootRoute, {
  params: { playlistId: Schema.FiniteFromString },
  beforeLoad: Effect.fnUntraced(function* ({ context, params }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: `/account/playlists/${params.playlistId}` },
      });
    }
    return { user: context.user };
  }),
  loader: ({ params }) =>
    fetchPlaylistDetail({
      page: 0,
      playlistId: toPlaylistId(params.playlistId),
    }),
  meta: ({ data }) => ({
    title: data ? `${data.playlist.title} — Manage Playlist` : "Playlist",
  }),
  path: "account/playlists/:playlistId",
  reactivityKeys: ({ params }) => [key("playlist", params.playlistId)],
  schema: PlaylistDetailResultSchema,
});

export const playlistsRoute = Route.make(rootRoute, {
  search: pageSearchParams,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    fetchPublicPlaylists({ page: Math.max(0, deps.page - 1) }),
  meta: () => ({ title: "Playlists — ViteSakuga" }),
  path: "playlists",
  reactivityKeys: () => [key("playlists")],
  schema: PublicPlaylistsResultSchema,
});

export const usersRoute = Route.make(rootRoute, {
  loader: () => fetchUsers({}),
  meta: () => ({ title: "Contributors — ViteSakuga" }),
  path: "users",
  reactivityKeys: () => [key("users")],
  schema: UsersListSchema,
});

export const userRoute = Route.make(rootRoute, {
  params: { id: Schema.String },
  loader: Effect.fnUntraced(function* ({ params }) {
    return yield* fetchContributorProfile({ userId: params.id }).pipe(
      Effect.catchIf(
        (error) =>
          error._tag === "AppServerError" && error.tag === "UserNotFoundError",
        () => Effect.fail(Route.notFound(`User ${params.id} not found`)),
      ),
    );
  }),
  meta: ({ data }) => ({
    title: data ? `${data.name} — ViteSakuga` : "Contributor — ViteSakuga",
  }),
  path: "users/:id",
  reactivityKeys: ({ params }) => [key("user", params.id)],
  schema: ContributorProfileSchema,
});

export const userIndexRoute = Route.make(userRoute, {
  search: postSearchParams,
  loaderDeps: ({ search }) => search,
  loader: ({ deps, params }) =>
    fetchUserPosts({
      page: 0,
      q: deps.q,
      tags: parseTagList(deps.tags),
      userId: params.id,
    }),
  path: "/",
  reactivityKeys: () => [key("posts")],
  schema: UserPostsResultSchema,
});

export const userPlaylistsRoute = Route.make(userRoute, {
  loader: ({ params }) => fetchUserPlaylists({ userId: params.id }),
  path: "playlists",
  reactivityKeys: ({ params }) => [key("userPlaylists", params.id)],
  schema: UserPlaylistsResultSchema,
});

export const userPlaylistDetailRoute = Route.make(userRoute, {
  params: { playlistId: Schema.FiniteFromString },
  search: pageSearchParams,
  loaderDeps: ({ search }) => search,
  loader: ({ deps, params }) =>
    fetchPlaylistDetail({
      page: Math.max(0, deps.page - 1),
      playlistId: toPlaylistId(params.playlistId),
    }),
  path: "playlists/:playlistId",
  reactivityKeys: ({ params }) => [key("playlist", params.playlistId)],
  schema: PlaylistDetailResultSchema,
});

export const adminRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/admin" },
      });
    }
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "moderation:view",
      })
    ) {
      return yield* Route.redirect(indexRoute);
    }
    return { user: context.user };
  }),
  meta: () => ({ title: "Admin — ViteSakuga" }),
  path: "admin",
});

export const adminPromotionsRoute = Route.make(adminRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "promotions:review",
      })
    ) {
      return yield* Route.redirect(adminRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Promotions — Admin — ViteSakuga" }),
  path: "promotions",
});

export const adminIndexRoute = Route.make(adminRoute, {
  beforeLoad: () => Route.redirect(adminPromotionsRoute),
  path: "/",
});

export const adminReportsRoute = Route.make(adminRoute, {
  meta: () => ({ title: "Reports — Admin — ViteSakuga" }),
  path: "reports",
});

export const adminRolesRoute = Route.make(adminRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "roles:assign",
      })
    ) {
      return yield* Route.redirect(adminRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Roles — Admin — ViteSakuga" }),
  path: "roles",
});

export const adminStorageRoute = Route.make(adminRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "storage:maintain",
      })
    ) {
      return yield* Route.redirect(adminRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Storage — Admin — ViteSakuga" }),
  path: "storage",
});

export const adminSuggestionsRoute = Route.make(adminRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "edits:approve",
      })
    ) {
      return yield* Route.redirect(adminRoute);
    }
    return {};
  }),
  meta: () => ({ title: "Suggestions — Admin — ViteSakuga" }),
  path: "suggestions",
});

export const wikiIndexRoute = Route.make(rootRoute, {
  meta: () => ({ title: "Wiki — ViteSakuga" }),
  path: "wiki",
});

const EditorialDocSchema = Schema.Struct({
  body: Schema.String,
  date: Schema.optional(Schema.String),
  summary: Schema.String,
  title: Schema.String,
});

export const wikiArticleRoute = Route.make(rootRoute, {
  params: { slug: Schema.String },
  loader: Effect.fnUntraced(function* ({ params }) {
    const article = findWikiArticle(params.slug);
    if (article === undefined) {
      return yield* Route.notFound(`Wiki article "${params.slug}" not found`);
    }
    const body = yield* Effect.promise(() => article.loadBody());
    return { body, summary: article.summary, title: article.title };
  }),
  meta: ({ data }) => ({
    title: data ? `${data.title} — Wiki — ViteSakuga` : "Wiki — ViteSakuga",
  }),
  path: "wiki/:slug",
  schema: EditorialDocSchema,
});

export const newsIndexRoute = Route.make(rootRoute, {
  meta: () => ({ title: "News — ViteSakuga" }),
  path: "news",
});

export const newsArticleRoute = Route.make(rootRoute, {
  params: { slug: Schema.String },
  loader: Effect.fnUntraced(function* ({ params }) {
    const entry = newsPosts.find((post) => post.slug === params.slug);
    if (entry === undefined) {
      return yield* Route.notFound(`News article "${params.slug}" not found`);
    }
    const body = yield* Effect.promise(() => entry.loadBody());
    return {
      body,
      date: entry.date,
      summary: entry.summary,
      title: entry.title,
    };
  }),
  meta: ({ data }) => ({
    title: data ? `${data.title} — News — ViteSakuga` : "News — ViteSakuga",
  }),
  path: "news/:slug",
  schema: EditorialDocSchema,
});

export const helpRoute = Route.make(rootRoute, {
  loader: Effect.fnUntraced(function* () {
    const mod = yield* Effect.promise(() => import("docs/help.md?raw"));
    return {
      body: mod.default,
      summary: "Guide to browsing, searching, and contributing on ViteSakuga.",
      title: "Help",
    };
  }),
  meta: () => ({ title: "Help — ViteSakuga" }),
  path: "help",
  schema: EditorialDocSchema,
});

export const notificationsRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/notifications" },
      });
    }
    return { user: context.user };
  }),
  loader: () => fetchNotifications({}),
  meta: () => ({ title: "Notifications — ViteSakuga" }),
  path: "notifications",
  reactivityKeys: () => [key("notifications")],
  schema: NotificationsResultSchema,
});

export const uploadRoute = Route.make(rootRoute, {
  beforeLoad: Effect.fnUntraced(function* ({ context }) {
    if (context.user === null) {
      return yield* Route.redirect(loginRoute, {
        search: { redirect: "/upload" },
      });
    }
    if (
      !hasPermission({
        capabilities: context.capabilities,
        permission: "posts:create",
      })
    ) {
      return yield* Route.redirect(indexRoute);
    }
    return { user: context.user };
  }),
  meta: () => ({ title: "Upload — ViteSakuga" }),
  path: "upload",
});

export const convertRoute = Route.make(rootRoute, {
  meta: () => ({ title: "Convert Video — ViteSakuga" }),
  path: "convert",
});
