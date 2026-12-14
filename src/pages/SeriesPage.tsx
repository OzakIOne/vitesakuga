/** @jsxImportSource @sigil/jsx */
import type { Schema } from "effect";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { postsRoute, seriesRoute } from "src/app/route-defs";
import type { PostWithVotesSchema } from "src/lib/api/posts";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Badge, EmptyState } from "src/ui/feedback";

import { PostCard } from "./PostCard";

type PostItem = Schema.Schema.Type<typeof PostWithVotesSchema>;

type EpisodeGroup = {
  readonly episodeNumber: number | null;
  readonly key: string;
  readonly label: string;
  readonly posts: ReadonlyArray<PostItem>;
  readonly seasonNumber: number | null;
};

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "100%",
});

const headerClass = css.class({
  borderBottomColor: "$tone-200",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 4,
  justifyContent: "space-between",
  paddingBottom: 5,
  _dark: {
    borderBottomColor: "$tone-800",
  },
});

const headerTitleWrapClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "3xl",
  fontWeight: "bold",
  lineHeight: "1.2",
  _dark: {
    color: "$tone-50",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const groupSectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const groupHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 2,
});

const groupTitleClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const gridClass = css.class({
  display: "grid",
  gap: 4,
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  sm: {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  lg: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  },
  xl: {
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  },
});

const groupPostsByEpisode = (
  posts: ReadonlyArray<PostItem>,
): ReadonlyArray<EpisodeGroup> => {
  const buckets = new Map<
    string,
    {
      episodeNumber: number | null;
      label: string;
      posts: Array<PostItem>;
      seasonNumber: number | null;
    }
  >();

  for (const post of posts) {
    const season = post.seasonNumber;
    const episode = post.episodeNumber;
    const bucketKey = `${season ?? "none"}:${episode ?? "none"}`;
    const existing = buckets.get(bucketKey);
    if (existing !== undefined) {
      existing.posts.push(post);
      continue;
    }
    const label =
      season !== null && episode !== null
        ? `Season ${season} · Episode ${episode}`
        : episode !== null
          ? `Episode ${episode}`
          : season !== null
            ? `Season ${season}`
            : "General / Unnumbered";
    buckets.set(bucketKey, {
      episodeNumber: episode,
      label,
      posts: [post],
      seasonNumber: season,
    });
  }

  return Array.from(buckets.entries())
    .map(([bucketKey, value]) => ({
      episodeNumber: value.episodeNumber,
      key: bucketKey,
      label: value.label,
      posts: value.posts,
      seasonNumber: value.seasonNumber,
    }))
    .toSorted((left, right) => {
      const leftSeason = left.seasonNumber ?? Number.MAX_SAFE_INTEGER;
      const rightSeason = right.seasonNumber ?? Number.MAX_SAFE_INTEGER;
      if (leftSeason !== rightSeason) {
        return leftSeason - rightSeason;
      }
      const leftEpisode = left.episodeNumber ?? Number.MAX_SAFE_INTEGER;
      const rightEpisode = right.episodeNumber ?? Number.MAX_SAFE_INTEGER;
      return leftEpisode - rightEpisode;
    });
};

const SeriesPage = (match: Route.MatchHandle<typeof seriesRoute>) => {
  const groups = () => groupPostsByEpisode(match.data().posts);

  return (
    <div class={pageClass}>
      <header class={headerClass}>
        <div class={headerTitleWrapClass}>
          <h1 class={titleClass}>{() => match.data().title}</h1>
          <p class={subtitleClass}>
            {() => {
              const count = match.data().posts.length;
              return `${count} ${count === 1 ? "post" : "posts"} across ${groups().length} ${groups().length === 1 ? "group" : "groups"}`;
            }}
          </p>
        </div>

        <Link search={{ q: match.params.seriesTitle }} to={postsRoute}>
          <Button size="sm" variant="outline">
            Search in Posts
          </Button>
        </Link>
      </header>

      {Show({
        children: For({
          children: (group) => (
            <section class={groupSectionClass}>
              <div class={groupHeaderClass}>
                <h2 class={groupTitleClass}>{group.label}</h2>
                <Badge tone="neutral">{group.posts.length}</Badge>
              </div>
              <div class={gridClass}>
                {For({
                  children: (post) => <PostCard post={post} />,
                  each: () => group.posts,
                  key: (post) => post.id,
                })}
              </div>
            </section>
          ),
          each: groups,
          key: (group) => group.key,
        }),
        fallback: (
          <EmptyState
            action={
              <Link to={postsRoute}>
                <Button size="sm" variant="solid">
                  Browse all posts
                </Button>
              </Link>
            }
            description="No posts have been linked to this series yet."
            title="No cuts found for this series"
          />
        ),
        when: () => match.data().posts.length > 0,
      })}
    </div>
  );
};

export default SeriesPage;
