import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { postSourceSchema } from "../db/schema/sakuga.utils";
import { PostId } from "../ids";
import {
  createVideoUploadUrlSchema,
  randomPostSchema,
  searchPostsRequestSchema,
  seriesHubSchema,
  updatePostInputSchema,
  VideoMetadataSchema,
} from "../posts/posts.schema";
import { AppServerError } from "./error";
import { PopularTagSchema, TagItemSchema } from "./tags";

const EncodedNumberOrString = Schema.Union([Schema.Number, Schema.String]);

const OptionalEncodedString = Schema.optionalKey(Schema.String);

const VideoMetadataEncodedSchema = Schema.optional(
  Schema.Struct({
    BitDepth: Schema.optional(EncodedNumberOrString),
    BitRate: Schema.optional(EncodedNumberOrString),
    ChromaSubsampling: OptionalEncodedString,
    CodecID: OptionalEncodedString,
    ColorSpace: OptionalEncodedString,
    DisplayAspectRatio: OptionalEncodedString,
    Duration: Schema.optional(EncodedNumberOrString),
    Encoded_Library_Name: OptionalEncodedString,
    Encoded_Library_Settings: OptionalEncodedString,
    Format_Profile: OptionalEncodedString,
    FrameCount: Schema.optional(EncodedNumberOrString),
    FrameRate: Schema.optional(EncodedNumberOrString),
    Height: Schema.optional(EncodedNumberOrString),
    Width: Schema.optional(EncodedNumberOrString),
    colour_primaries: OptionalEncodedString,
  }),
);

const EncodedTimestampSchema = Schema.Union([
  Schema.String,
  Schema.DateFromString,
]);

export const PaginationMetaSchema = Schema.Struct({
  currentPage: Schema.Number,
  hasMore: Schema.Boolean,
  hasPrevious: Schema.Boolean,
  limit: Schema.Number,
  offset: Schema.Number,
  total: Schema.Number,
  totalPages: Schema.Number,
});

export const PostEncodedSchema = Schema.Struct({
  animeTitle: Schema.NullOr(Schema.String),
  chapterNumber: Schema.NullOr(Schema.Number),
  createdAt: EncodedTimestampSchema,
  description: Schema.String,
  episodeNumber: Schema.NullOr(Schema.Number),
  id: Schema.Number,
  relatedPostId: Schema.NullOr(Schema.Number),
  seasonNumber: Schema.NullOr(Schema.Number),
  source: Schema.NullOr(Schema.String),
  sourceType: Schema.NullOr(postSourceSchema),
  thumbnailKey: Schema.String,
  title: Schema.String,
  userId: Schema.String,
  version: Schema.optional(Schema.Number),
  videoKey: Schema.NullOr(Schema.String),
  videoMetadata: VideoMetadataEncodedSchema,
  volumeNumber: Schema.NullOr(Schema.Number),
});

export const PostWithVotesSchema = Schema.Struct({
  ...PostEncodedSchema.fields,
  dislikes: Schema.Number,
  likes: Schema.Number,
});

export const PostSelectSchema = Schema.Struct({
  animeTitle: Schema.NullOr(Schema.String),
  chapterNumber: Schema.NullOr(Schema.Number),
  createdAt: Schema.DateFromString,
  description: Schema.String,
  episodeNumber: Schema.NullOr(Schema.Number),
  id: PostId,
  relatedPostId: Schema.NullOr(PostId),
  seasonNumber: Schema.NullOr(Schema.Number),
  source: Schema.NullOr(Schema.String),
  sourceType: Schema.NullOr(postSourceSchema),
  thumbnailKey: Schema.String,
  title: Schema.String,
  userId: Schema.String,
  version: Schema.Number,
  videoKey: Schema.NullOr(Schema.String),
  videoMetadata: VideoMetadataSchema,
  volumeNumber: Schema.NullOr(Schema.Number),
});

export const PostsSearchResultSchema = Schema.Struct({
  data: Schema.Array(PostWithVotesSchema),
  meta: Schema.Struct({
    pagination: PaginationMetaSchema,
    popularTags: Schema.Array(PopularTagSchema),
  }),
});

export const RandomPostIdSchema = Schema.NullOr(PostId);

export const SeriesHubResultSchema = Schema.Struct({
  posts: Schema.Array(PostWithVotesSchema),
  title: Schema.String,
});

export const PostDetailResultSchema = Schema.Struct({
  images: Schema.Array(Schema.String),
  post: Schema.Struct({
    animeTitle: Schema.NullOr(Schema.String),
    chapterNumber: Schema.NullOr(Schema.Number),
    createdAt: Schema.String,
    description: Schema.String,
    episodeNumber: Schema.NullOr(Schema.Number),
    id: PostId,
    relatedPostId: Schema.NullOr(PostId),
    seasonNumber: Schema.NullOr(Schema.Number),
    source: Schema.NullOr(Schema.String),
    sourceType: Schema.NullOr(postSourceSchema),
    thumbnailKey: Schema.String,
    title: Schema.String,
    version: Schema.Number,
    videoKey: Schema.NullOr(Schema.String),
    videoMetadata: VideoMetadataSchema,
    volumeNumber: Schema.NullOr(Schema.Number),
  }),
  relatedPost: Schema.NullOr(PostEncodedSchema),
  tags: Schema.Array(TagItemSchema),
  user: Schema.Struct({
    id: Schema.String,
    image: Schema.NullOr(Schema.String),
    name: Schema.String,
  }),
});

export const VideoUploadUrlResultSchema = Schema.Struct({
  contentType: Schema.String,
  key: Schema.String,
  requiredHeaders: Schema.Record(Schema.String, Schema.String),
  url: Schema.String,
});

export const searchPosts = ServerFn.make("searchPosts", {
  error: AppServerError,
  payload: searchPostsRequestSchema.fields,
  success: PostsSearchResultSchema,
});

export const fetchRandomPostId = ServerFn.make("fetchRandomPostId", {
  error: AppServerError,
  payload: randomPostSchema.fields,
  success: RandomPostIdSchema,
});

export const fetchSeriesHub = ServerFn.make("fetchSeriesHub", {
  error: AppServerError,
  payload: seriesHubSchema.fields,
  success: SeriesHubResultSchema,
});

export const fetchPostDetailVersion = ServerFn.make("fetchPostDetailVersion", {
  error: AppServerError,
  payload: {
    postId: Schema.Number,
  },
  success: Schema.Number,
});

export const fetchPostDetail = ServerFn.make("fetchPostDetail", {
  error: AppServerError,
  payload: {
    postId: Schema.Number,
  },
  success: PostDetailResultSchema,
});

export const createVideoUploadUrl = ServerFn.make("createVideoUploadUrl", {
  error: AppServerError,
  payload: createVideoUploadUrlSchema.fields,
  success: VideoUploadUrlResultSchema,
});

export const updatePost = ServerFn.make("updatePost", {
  error: AppServerError,
  payload: updatePostInputSchema.fields,
  success: PostSelectSchema,
});
