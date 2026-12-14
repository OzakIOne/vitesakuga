import {
  Array as EffectArray,
  Effect,
  Option,
  Record as EffectRecord,
  Schema,
} from "effect";
import { Reactivity } from "effect/reactivity";
import type { ServerFn } from "sigil/fn";

import { AccountService, AccountServiceLive } from "../auth/account.service";
import { SessionService } from "../auth/session.effect";
import {
  CommentsService,
  CommentsServiceLive,
} from "../comments/comments.service";
import { safeParseStrict } from "../effect/schema.utils";
import {
  ModerationService,
  ModerationServiceLive,
} from "../moderation/moderation.service";
import {
  NotificationsService,
  NotificationsServiceLive,
} from "../notifications/notifications.service";
import {
  PlaylistsService,
  PlaylistsServiceLive,
} from "../playlists/playlists.service";
import {
  PostEditsService,
  PostEditsServiceLive,
} from "../post-edits/post-edits.service";
import {
  PostsReadService,
  PostsReadServiceLive,
} from "../posts/posts-read.service";
import { FormFileUploadSchema } from "../posts/posts.schema";
import { PostsService, PostsServiceLive } from "../posts/posts.service";
import {
  PromotionsService,
  PromotionsServiceLive,
} from "../promotions/promotions.service";
import {
  PostReportsService,
  PostReportsServiceLive,
} from "../reports/reports.service";
import {
  SavedSearchesService,
  SavedSearchesServiceLive,
} from "../saved-searches/saved-searches.service";
import {
  baseLayerFactories,
  resolveMiddlewareLayer,
} from "../server-fn.handler";
import { TagsService, TagsServiceLive } from "../tags/tags.service";
import { UsersService, UsersServiceLive } from "../users/users.service";
import { VideosService, VideosServiceLive } from "../videos/videos.service";
import { PostVotesService, PostVotesServiceLive } from "../votes/votes.service";
import {
  deleteAccount,
  getAccountSecurity,
  getUserSessionContext,
} from "./auth";
import {
  addComment,
  deleteComment,
  fetchComments,
  updateComment,
} from "./comments";
import { key } from "./keys";
import {
  assignUserRole,
  fetchAccountModerationEvents,
  fetchModerationOverview,
  suspendUser,
  unsuspendUser,
} from "./moderation";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications";
import {
  addPostToPlaylist,
  bulkAddPostsToPlaylist,
  bulkRemovePostsFromPlaylist,
  createPlaylist,
  deletePlaylist,
  fetchPlaylistDetail,
  fetchPlaylistsForPost,
  fetchPublicPlaylists,
  fetchUserPlaylists,
  removePostFromPlaylist,
  reorderPlaylistPosts,
  updatePlaylist,
} from "./playlists";
import {
  approveEdit,
  fetchPostEdits,
  proposeEdit,
  rejectEdit,
} from "./post-edits";
import {
  createVideoUploadUrl,
  fetchPostDetail,
  fetchPostDetailVersion,
  fetchRandomPostId,
  fetchSeriesHub,
  searchPosts,
  updatePost,
} from "./posts";
import {
  approvePromotion,
  fetchPromotionQueue,
  rejectPromotion,
} from "./promotions";
import { submitPostReport } from "./reports";
import {
  deleteSavedSearch,
  fetchSavedSearches,
  saveSearch,
} from "./saved-searches";
import { createSigilEndpoint } from "./sigil-endpoint";
import {
  getAllPopularTags,
  getAllTags,
  getTagFollowState,
  setTagFollowed,
} from "./tags";
import { findUploadRequestRejection } from "./upload-request-guard";
import {
  fetchContributorProfile,
  fetchMentionableUsers,
  fetchUserPosts,
  fetchUsers,
} from "./users";
import { previewGc, runGc } from "./videos";
import {
  fetchLikedPosts,
  fetchPostVotes,
  removePostVote,
  setPostVote,
} from "./votes";

const getUserSessionContextEndpoint = createSigilEndpoint({
  access: "public",
  base: resolveMiddlewareLayer,
  operation: "getClientSession",
  service: SessionService,
});

const getAccountSecurityEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: AccountServiceLive,
  operation: "getHasPassword",
  service: AccountService,
});

const deleteAccountEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("session"), key("accountSecurity")],
  layer: AccountServiceLive,
  operation: "deleteAccount",
  service: AccountService,
});

const fetchCommentsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: CommentsServiceLive,
  operation: "fetch",
  service: CommentsService,
});

const addCommentEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("comments", input.postId)],
  layer: CommentsServiceLive,
  operation: "add",
  service: CommentsService,
});

const deleteCommentEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: CommentsServiceLive,
  operation: "delete_",
  service: CommentsService,
});

const updateCommentEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: CommentsServiceLive,
  operation: "update",
  service: CommentsService,
});

const fetchModerationOverviewEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: ModerationServiceLive,
  operation: "overview",
  service: ModerationService,
});

const fetchAccountModerationEventsEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: ModerationServiceLive,
  operation: "listRecentAccountModerationEvents",
  service: ModerationService,
});

const suspendUserEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("moderation"),
    key("users"),
    key("user", input.userId),
  ],
  layer: ModerationServiceLive,
  operation: "suspendUser",
  service: ModerationService,
});

const unsuspendUserEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("moderation"),
    key("users"),
    key("user", input.userId),
  ],
  layer: ModerationServiceLive,
  operation: "unsuspendUser",
  service: ModerationService,
});

const assignUserRoleEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("moderation"),
    key("users"),
    key("user", input.userId),
  ],
  layer: ModerationServiceLive,
  operation: "setUserRole",
  service: ModerationService,
});

const fetchNotificationsEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: NotificationsServiceLive,
  operation: "list",
  service: NotificationsService,
});

const markAllNotificationsReadEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("notifications")],
  layer: NotificationsServiceLive,
  operation: "markAllRead",
  service: NotificationsService,
});

const markNotificationReadEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("notifications")],
  layer: NotificationsServiceLive,
  operation: "markRead",
  service: NotificationsService,
});

const createPlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (_input, result) => [
    key("playlists"),
    key("userPlaylists", result.user_id),
  ],
  layer: PlaylistsServiceLive,
  operation: "create",
  service: PlaylistsService,
});

const updatePlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input, result) => [
    key("playlists"),
    key("playlist", input.playlistId),
    key("userPlaylists", result.user_id),
  ],
  layer: PlaylistsServiceLive,
  operation: "update",
  service: PlaylistsService,
});

const deletePlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("playlists"), key("playlist", input.playlistId)],
  layer: PlaylistsServiceLive,
  operation: "delete_",
  service: PlaylistsService,
});

const addPostToPlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("playlists"),
    key("playlist", input.playlistId),
    key("postPlaylists", input.postId),
  ],
  layer: PlaylistsServiceLive,
  operation: "addPost",
  service: PlaylistsService,
});

const removePostFromPlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("playlists"),
    key("playlist", input.playlistId),
    key("postPlaylists", input.postId),
  ],
  layer: PlaylistsServiceLive,
  operation: "removePost",
  service: PlaylistsService,
});

const bulkAddPostsToPlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("playlists"),
    key("playlist", input.playlistId),
    ...EffectArray.map(input.postIds, (postId) => key("postPlaylists", postId)),
  ],
  layer: PlaylistsServiceLive,
  operation: "bulkAddPosts",
  service: PlaylistsService,
});

const bulkRemovePostsFromPlaylistEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("playlists"),
    key("playlist", input.playlistId),
    ...EffectArray.map(input.postIds, (postId) => key("postPlaylists", postId)),
  ],
  layer: PlaylistsServiceLive,
  operation: "bulkRemovePosts",
  service: PlaylistsService,
});

const reorderPlaylistPostsEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("playlists"), key("playlist", input.playlistId)],
  layer: PlaylistsServiceLive,
  operation: "reorder",
  service: PlaylistsService,
});

const fetchUserPlaylistsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: PlaylistsServiceLive,
  operation: "fetchUserPlaylists",
  service: PlaylistsService,
});

const fetchPublicPlaylistsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PlaylistsServiceLive,
  operation: "fetchPublicPlaylists",
  service: PlaylistsService,
});

const fetchPlaylistDetailEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: PlaylistsServiceLive,
  operation: "fetchDetail",
  service: PlaylistsService,
});

const fetchPlaylistsForPostEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: PlaylistsServiceLive,
  operation: "fetchForPost",
  service: PlaylistsService,
});

const proposeEditEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("postEdits", input.postId), key("moderation")],
  layer: PostEditsServiceLive,
  operation: "propose",
  service: PostEditsService,
});

const approveEditEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("moderation"), key("posts")],
  layer: PostEditsServiceLive,
  operation: "approve",
  service: PostEditsService,
});

const rejectEditEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("moderation")],
  layer: PostEditsServiceLive,
  operation: "reject",
  service: PostEditsService,
});

const fetchPostEditsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PostEditsServiceLive,
  operation: "listForPost",
  service: PostEditsService,
});

const searchPostsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: PostsReadServiceLive,
  operation: "search",
  service: PostsReadService,
});

const fetchRandomPostIdEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PostsReadServiceLive,
  operation: "fetchRandomPost",
  service: PostsReadService,
});

const fetchSeriesHubEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PostsReadServiceLive,
  operation: "fetchSeriesHub",
  service: PostsReadService,
});

const fetchPostDetailVersionEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PostsReadServiceLive,
  operation: "fetchDetailVersion",
  service: PostsReadService,
});

const fetchPostDetailEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: PostsReadServiceLive,
  operation: "fetchDetail",
  service: PostsReadService,
});

const createVideoUploadUrlEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: PostsServiceLive,
  operation: "createVideoUploadUrl",
  service: PostsService,
});

const updatePostEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("post", input.postId), key("posts")],
  layer: PostsServiceLive,
  operation: "update",
  service: PostsService,
});

const uploadPostEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("posts")],
  layer: PostsServiceLive,
  operation: "upload",
  service: PostsService,
});

const fetchPromotionQueueEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: PromotionsServiceLive,
  operation: "queue",
  service: PromotionsService,
});

const approvePromotionEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("promotions"),
    key("users"),
    key("user", input.userId),
  ],
  layer: PromotionsServiceLive,
  operation: "approve",
  service: PromotionsService,
});

const rejectPromotionEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [
    key("promotions"),
    key("users"),
    key("user", input.userId),
  ],
  layer: PromotionsServiceLive,
  operation: "reject",
  service: PromotionsService,
});

const submitPostReportEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("moderation")],
  layer: PostReportsServiceLive,
  operation: "submit",
  service: PostReportsService,
});

const saveSearchEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("savedSearches")],
  layer: SavedSearchesServiceLive,
  operation: "save",
  service: SavedSearchesService,
});

const fetchSavedSearchesEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: SavedSearchesServiceLive,
  operation: "list",
  service: SavedSearchesService,
});

const deleteSavedSearchEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: () => [key("savedSearches")],
  layer: SavedSearchesServiceLive,
  operation: "delete_",
  service: SavedSearchesService,
});

const getAllTagsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: TagsServiceLive,
  operation: "all",
  service: TagsService,
});

const getAllPopularTagsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: TagsServiceLive,
  operation: "popular",
  service: TagsService,
});

const getTagFollowStateEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: TagsServiceLive,
  operation: "getFollowState",
  service: TagsService,
});

const setTagFollowedEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("tagFollow", input.tagName), key("tags")],
  layer: TagsServiceLive,
  operation: "setFollowed",
  service: TagsService,
});

const fetchUsersEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: UsersServiceLive,
  operation: "all",
  service: UsersService,
});

const fetchMentionableUsersEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: UsersServiceLive,
  operation: "searchMentionable",
  service: UsersService,
});

const fetchUserPostsEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: UsersServiceLive,
  operation: "userPosts",
  service: UsersService,
});

const fetchContributorProfileEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.db,
  layer: UsersServiceLive,
  operation: "contributorProfile",
  service: UsersService,
});

const previewGcEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: VideosServiceLive,
  operation: "gcPreview",
  service: VideosService,
});

const runGcEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: VideosServiceLive,
  operation: "gcRun",
  service: VideosService,
});

const fetchPostVotesEndpoint = createSigilEndpoint({
  access: "public",
  base: baseLayerFactories.auth,
  layer: PostVotesServiceLive,
  operation: "get",
  service: PostVotesService,
});

const setPostVoteEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("votes", input.postId), key("likedPosts")],
  layer: PostVotesServiceLive,
  operation: "set",
  service: PostVotesService,
});

const removePostVoteEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  invalidate: (input) => [key("votes", input.postId), key("likedPosts")],
  layer: PostVotesServiceLive,
  operation: "remove",
  service: PostVotesService,
});

const fetchLikedPostsEndpoint = createSigilEndpoint({
  access: "policy",
  base: baseLayerFactories.auth,
  layer: PostVotesServiceLive,
  operation: "fetchLikedPosts",
  service: PostVotesService,
});

export const sigilServerFnImplementations: ReadonlyArray<
  ServerFn.Implementation<Reactivity.Reactivity>
> = [
  getUserSessionContext.implement(() =>
    getUserSessionContextEndpoint(undefined),
  ),
  getAccountSecurity.implement(() => getAccountSecurityEndpoint(undefined)),
  deleteAccount.implement((input) => deleteAccountEndpoint(input)),

  fetchComments.implement((input) => fetchCommentsEndpoint(input.postId)),
  addComment.implement((input) => addCommentEndpoint(input)),
  deleteComment.implement((input) => deleteCommentEndpoint(input)),
  updateComment.implement((input) => updateCommentEndpoint(input)),

  fetchModerationOverview.implement(() =>
    fetchModerationOverviewEndpoint(undefined),
  ),
  fetchAccountModerationEvents.implement((input) =>
    fetchAccountModerationEventsEndpoint(input),
  ),
  suspendUser.implement((input) => suspendUserEndpoint(input)),
  unsuspendUser.implement((input) => unsuspendUserEndpoint(input)),
  assignUserRole.implement((input) => assignUserRoleEndpoint(input)),

  fetchNotifications.implement(() => fetchNotificationsEndpoint(undefined)),
  markAllNotificationsRead.implement(() =>
    markAllNotificationsReadEndpoint(undefined),
  ),
  markNotificationRead.implement((input) =>
    markNotificationReadEndpoint(input.notificationId),
  ),

  createPlaylist.implement((input) => createPlaylistEndpoint(input)),
  updatePlaylist.implement((input) => updatePlaylistEndpoint(input)),
  deletePlaylist.implement((input) => deletePlaylistEndpoint(input)),
  addPostToPlaylist.implement((input) => addPostToPlaylistEndpoint(input)),
  removePostFromPlaylist.implement((input) =>
    removePostFromPlaylistEndpoint(input),
  ),
  bulkAddPostsToPlaylist.implement((input) =>
    bulkAddPostsToPlaylistEndpoint(input),
  ),
  bulkRemovePostsFromPlaylist.implement((input) =>
    bulkRemovePostsFromPlaylistEndpoint(input),
  ),
  reorderPlaylistPosts.implement((input) =>
    reorderPlaylistPostsEndpoint(input),
  ),
  fetchUserPlaylists.implement((input) =>
    fetchUserPlaylistsEndpoint(input.userId),
  ),
  fetchPublicPlaylists.implement((input) =>
    fetchPublicPlaylistsEndpoint(input),
  ),
  fetchPlaylistDetail.implement((input) => fetchPlaylistDetailEndpoint(input)),
  fetchPlaylistsForPost.implement((input) =>
    fetchPlaylistsForPostEndpoint(input.postId),
  ),

  proposeEdit.implement((input) => proposeEditEndpoint(input)),
  approveEdit.implement((input) => approveEditEndpoint(input)),
  rejectEdit.implement((input) => rejectEditEndpoint(input)),
  fetchPostEdits.implement((input) => fetchPostEditsEndpoint(input)),

  searchPosts.implement((input) => searchPostsEndpoint(input)),
  fetchRandomPostId.implement((input) => fetchRandomPostIdEndpoint(input)),
  fetchSeriesHub.implement((input) => fetchSeriesHubEndpoint(input)),
  fetchPostDetailVersion.implement((input) =>
    fetchPostDetailVersionEndpoint(input.postId),
  ),
  fetchPostDetail.implement((input) => fetchPostDetailEndpoint(input.postId)),
  createVideoUploadUrl.implement((input) =>
    createVideoUploadUrlEndpoint(input),
  ),
  updatePost.implement((input) => updatePostEndpoint(input)),

  fetchPromotionQueue.implement(() => fetchPromotionQueueEndpoint(undefined)),
  approvePromotion.implement((input) => approvePromotionEndpoint(input)),
  rejectPromotion.implement((input) => rejectPromotionEndpoint(input)),

  submitPostReport.implement((input) => submitPostReportEndpoint(input)),

  saveSearch.implement((input) => saveSearchEndpoint(input)),
  fetchSavedSearches.implement(() => fetchSavedSearchesEndpoint(undefined)),
  deleteSavedSearch.implement((input) => deleteSavedSearchEndpoint(input)),

  getAllTags.implement(() => getAllTagsEndpoint(undefined)),
  getAllPopularTags.implement(() => getAllPopularTagsEndpoint(undefined)),
  getTagFollowState.implement((input) => getTagFollowStateEndpoint(input)),
  setTagFollowed.implement((input) => setTagFollowedEndpoint(input)),

  fetchUsers.implement(() => fetchUsersEndpoint(undefined)),
  fetchMentionableUsers.implement((input) =>
    fetchMentionableUsersEndpoint(input),
  ),
  fetchUserPosts.implement((input) => fetchUserPostsEndpoint(input)),
  fetchContributorProfile.implement((input) =>
    fetchContributorProfileEndpoint(input),
  ),

  previewGc.implement(() => previewGcEndpoint(undefined)),
  runGc.implement(() => runGcEndpoint(undefined)),

  fetchPostVotes.implement((input) => fetchPostVotesEndpoint(input.postId)),
  setPostVote.implement((input) => setPostVoteEndpoint(input)),
  removePostVote.implement((input) => removePostVoteEndpoint(input)),
  fetchLikedPosts.implement((input) => fetchLikedPostsEndpoint(input)),
];

const statusForErrorTag = (tag: string): number => {
  switch (tag) {
    case "ValidationError":
      return 400;
    case "UnauthorizedError":
    case "ReauthenticationRequiredError":
      return 401;
    case "ForbiddenError":
    case "AccountSuspendedError":
      return 403;
    default:
      return 500;
  }
};

const jsonErrorResponse = (tag: string, message: string): Response =>
  Response.json(
    { error: { message, tag } },
    { status: statusForErrorTag(tag) },
  );

const JsonUnknownSchema = Schema.fromJsonString(Schema.Unknown);

const parseJsonFormField = (
  entry: FormDataEntryValue | undefined,
  fieldName: string,
) => {
  if (entry === undefined) {
    return Effect.succeed(undefined);
  }
  if (entry instanceof File) {
    return Effect.fail({
      message: `Field "${fieldName}" must be a string`,
      tag: "ValidationError",
    });
  }
  return Schema.decodeUnknownEffect(JsonUnknownSchema)(entry).pipe(
    Effect.mapError(() => ({
      message: `Invalid JSON in "${fieldName}" field`,
      tag: "ValidationError",
    })),
  );
};

export const handleMultipartUpload = (input: {
  readonly allowedOrigin: string;
  readonly request: Request;
}): Promise<Response> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const request = input.request;
      const sessionLayer = yield* Effect.promise(() =>
        resolveMiddlewareLayer(),
      );
      const rejection = yield* findUploadRequestRejection(input).pipe(
        Effect.provide(sessionLayer),
        Effect.mapError((error) => ({
          message: error.message,
          tag: error._tag,
        })),
      );
      if (Option.isSome(rejection)) {
        return Response.json(
          {
            error: {
              message: rejection.value.message,
              tag: rejection.value.tag,
            },
          },
          { status: rejection.value.status },
        );
      }

      const formData = yield* Effect.tryPromise({
        catch: () => ({
          message: "Failed to parse multipart form data",
          tag: "ValidationError",
        }),
        try: () => request.formData(),
      });

      const raw = EffectRecord.fromEntries(formData.entries());
      const tags = raw["tags"]
        ? yield* parseJsonFormField(raw["tags"], "tags")
        : [];
      const videoMetadata = raw["videoMetadata"]
        ? yield* parseJsonFormField(raw["videoMetadata"], "videoMetadata")
        : undefined;
      const imageDimensions = raw["imageDimensions"]
        ? yield* parseJsonFormField(raw["imageDimensions"], "imageDimensions")
        : undefined;
      const imageFiles = EffectArray.filter(
        formData.getAll("images"),
        (entry): entry is File => entry instanceof File,
      );

      const normalized = {
        ...raw,
        imageDimensions,
        tags,
        videoMetadata,
        ...(imageFiles.length > 0 && { images: imageFiles }),
      };

      const parsed = safeParseStrict(FormFileUploadSchema)(normalized);
      if (!parsed.success) {
        return jsonErrorResponse("ValidationError", parsed.message);
      }

      const result = yield* uploadPostEndpoint(parsed.data).pipe(
        Effect.provide(Reactivity.layer),
      );
      return Response.json({ id: result.id }, { status: 200 });
    }).pipe(
      Effect.catch((error) =>
        Effect.succeed(jsonErrorResponse(error.tag, error.message)),
      ),
    ),
  );
