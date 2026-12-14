import { Route } from "sigil/router";

export const key = Route.keys<{
  accountSecurity: void;
  comments: number;
  likedPosts: void;
  moderation: void;
  notifications: void;
  playlist: number;
  playlists: void;
  post: number;
  postEdits: number;
  postPlaylists: number;
  posts: void;
  promotions: void;
  savedSearches: void;
  series: string;
  session: void;
  tagFollow: string;
  tags: void;
  user: string;
  userPlaylists: string;
  users: void;
  votes: number;
}>();
