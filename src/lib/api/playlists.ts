import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { PlaylistId } from "../ids";
import {
  addPostToPlaylistInputSchema,
  bulkAddPostsToPlaylistInputSchema,
  bulkRemovePostsFromPlaylistInputSchema,
  createPlaylistInputSchema,
  fetchPlaylistDetailSchema,
  fetchPublicPlaylistsSchema,
  removePostFromPlaylistInputSchema,
  reorderPlaylistPostsInputSchema,
  updatePlaylistInputSchema,
} from "../playlists/playlists.schema";
import { AppServerError } from "./error";

export const PaginationMetaSchema = Schema.Struct({
  currentPage: Schema.Number,
  hasMore: Schema.Boolean,
  hasPrevious: Schema.Boolean,
  limit: Schema.Number,
  offset: Schema.Number,
  total: Schema.Number,
  totalPages: Schema.Number,
});

export const PlaylistRowSchema = Schema.Struct({
  created_at: Schema.String,
  description: Schema.NullOr(Schema.String),
  id: Schema.Number,
  is_public: Schema.Boolean,
  title: Schema.String,
  updated_at: Schema.String,
  user_id: Schema.String,
});

export const PlaylistWithMetaSchema = Schema.Struct({
  ...PlaylistRowSchema.fields,
  post_count: Schema.Number,
  thumbnail_key: Schema.NullOr(Schema.String),
});

export const PublicPlaylistRowSchema = Schema.Struct({
  ...PlaylistWithMetaSchema.fields,
  user_image: Schema.NullOr(Schema.String),
  user_name: Schema.String,
});

export const PublicPlaylistsResultSchema = Schema.Struct({
  data: Schema.Array(PublicPlaylistRowSchema),
  meta: Schema.Struct({
    pagination: PaginationMetaSchema,
  }),
});

export const PlaylistForPostCheckSchema = Schema.Struct({
  ...PlaylistRowSchema.fields,
  contains_post: Schema.Boolean,
});

export const PlaylistPostRowSchema = Schema.Struct({
  added_at: Schema.String,
  created_at: Schema.NullOr(Schema.String),
  description: Schema.NullOr(Schema.String),
  id: Schema.NullOr(Schema.Number),
  position: Schema.Number,
  post_id: Schema.Number,
  thumbnail_key: Schema.NullOr(Schema.String),
  title: Schema.NullOr(Schema.String),
  user_id: Schema.NullOr(Schema.String),
  user_name: Schema.NullOr(Schema.String),
  video_key: Schema.NullOr(Schema.String),
});

export const PostOrphanSchema = Schema.Struct({
  added_at: Schema.String,
  orphan: Schema.Literal(true),
  position: Schema.Number,
  post_id: Schema.Number,
});

export const PlaylistDetailItemSchema = Schema.Union([
  PostOrphanSchema,
  PlaylistPostRowSchema,
]);

export const PlaylistDetailResultSchema = Schema.Struct({
  data: Schema.Array(PlaylistDetailItemSchema),
  meta: Schema.Struct({
    pagination: PaginationMetaSchema,
  }),
  playlist: PlaylistWithMetaSchema,
});

export const PlaylistSuccessResultSchema = Schema.Struct({
  success: Schema.Boolean,
});

export const AddPostToPlaylistResultSchema = Schema.Struct({
  playlist_id: Schema.Number,
  position: Schema.Number,
  post_id: Schema.Number,
});

export const BulkAddPostsResultSchema = Schema.Struct({
  added: Schema.Number,
  already_added: Schema.Number,
  not_found: Schema.Number,
  playlist_id: Schema.Number,
});

export const BulkRemovePostsResultSchema = Schema.Struct({
  playlist_id: Schema.Number,
  removed: Schema.Number,
});

export const UserPlaylistsResultSchema = Schema.Array(PlaylistWithMetaSchema);

export const PlaylistsForPostResultSchema = Schema.Array(
  PlaylistForPostCheckSchema,
);

export const createPlaylist = ServerFn.make("createPlaylist", {
  error: AppServerError,
  payload: createPlaylistInputSchema.fields,
  success: PlaylistRowSchema,
});

export const updatePlaylist = ServerFn.make("updatePlaylist", {
  error: AppServerError,
  payload: updatePlaylistInputSchema.fields,
  success: PlaylistRowSchema,
});

export const deletePlaylist = ServerFn.make("deletePlaylist", {
  error: AppServerError,
  payload: { playlistId: PlaylistId },
  success: PlaylistSuccessResultSchema,
});

export const addPostToPlaylist = ServerFn.make("addPostToPlaylist", {
  error: AppServerError,
  payload: addPostToPlaylistInputSchema.fields,
  success: AddPostToPlaylistResultSchema,
});

export const removePostFromPlaylist = ServerFn.make("removePostFromPlaylist", {
  error: AppServerError,
  payload: removePostFromPlaylistInputSchema.fields,
  success: PlaylistSuccessResultSchema,
});

export const bulkAddPostsToPlaylist = ServerFn.make("bulkAddPostsToPlaylist", {
  error: AppServerError,
  payload: bulkAddPostsToPlaylistInputSchema.fields,
  success: BulkAddPostsResultSchema,
});

export const bulkRemovePostsFromPlaylist = ServerFn.make(
  "bulkRemovePostsFromPlaylist",
  {
    error: AppServerError,
    payload: bulkRemovePostsFromPlaylistInputSchema.fields,
    success: BulkRemovePostsResultSchema,
  },
);

export const reorderPlaylistPosts = ServerFn.make("reorderPlaylistPosts", {
  error: AppServerError,
  payload: reorderPlaylistPostsInputSchema.fields,
  success: PlaylistSuccessResultSchema,
});

export const fetchUserPlaylists = ServerFn.make("fetchUserPlaylists", {
  error: AppServerError,
  payload: { userId: Schema.String },
  success: UserPlaylistsResultSchema,
});

export const fetchPublicPlaylists = ServerFn.make("fetchPublicPlaylists", {
  error: AppServerError,
  payload: fetchPublicPlaylistsSchema.fields,
  success: PublicPlaylistsResultSchema,
});

export const fetchPlaylistDetail = ServerFn.make("fetchPlaylistDetail", {
  error: AppServerError,
  payload: fetchPlaylistDetailSchema.fields,
  success: PlaylistDetailResultSchema,
});

export const fetchPlaylistsForPost = ServerFn.make("fetchPlaylistsForPost", {
  error: AppServerError,
  payload: { postId: Schema.Number },
  success: PlaylistsForPostResultSchema,
});
