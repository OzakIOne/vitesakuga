import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import {
  contributorProfileSchema,
  fetchContributorProfileInputSchema,
  fetchUserInputSchema,
  mentionableUserSchema,
  mentionSearchInputSchema,
  userPublicSchema,
} from "../users/users.schema";
import { AppServerError } from "./error";
import { PaginationMetaSchema, PostWithVotesSchema } from "./posts";
import { PopularTagSchema } from "./tags";

export const UsersListSchema = Schema.Array(userPublicSchema);

export const MentionableUsersListSchema = Schema.Array(mentionableUserSchema);

export const UserPostsResultSchema = Schema.Struct({
  data: Schema.Array(PostWithVotesSchema),
  meta: Schema.Struct({
    pagination: PaginationMetaSchema,
    popularTags: Schema.Array(PopularTagSchema),
  }),
  user: userPublicSchema,
});

export const ContributorProfileSchema = contributorProfileSchema;

export const fetchUsers = ServerFn.make("fetchUsers", {
  error: AppServerError,
  payload: {},
  success: UsersListSchema,
});

export const fetchMentionableUsers = ServerFn.make("fetchMentionableUsers", {
  error: AppServerError,
  payload: mentionSearchInputSchema.fields,
  success: MentionableUsersListSchema,
});

export const fetchUserPosts = ServerFn.make("fetchUserPosts", {
  error: AppServerError,
  payload: fetchUserInputSchema.fields,
  success: UserPostsResultSchema,
});

export const fetchContributorProfile = ServerFn.make(
  "fetchContributorProfile",
  {
    error: AppServerError,
    payload: fetchContributorProfileInputSchema.fields,
    success: ContributorProfileSchema,
  },
);
