/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { postsRoute, seriesRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { hasPermission } from "src/lib/auth/capabilities";
import { buildSeriesArchive } from "src/lib/posts/series-hubs";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Badge, EmptyState } from "src/ui/feedback";
import { usePostModals } from "src/ui/post-modals";

import { PostCard, type PostCardActions } from "./PostCard";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginInline: "auto",
  maxWidth: "7xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "full",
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

const badgesRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const sectionHeadingClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-100",
  },
});

const groupHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 2,
});

const groupTitleClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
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

const reviewCardWrapClass = css.class({
  borderColor: "$warning-400",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "2px",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  padding: 2,
  _dark: {
    borderColor: "$warning-700",
  },
});

const reviewNoteClass = css.class({
  backgroundColor: "$warning-50",
  borderRadius: "md",
  color: "$warning-900",
  fontSize: "xs",
  paddingBlock: 1.5,
  paddingInline: 2.5,
  _dark: {
    backgroundColor: "$warning-950/40",
    color: "$warning-200",
  },
});

const SeriesPage = (match: Route.MatchHandle<typeof seriesRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;
    const modals = yield* usePostModals();

    const capabilities = () => match.context().capabilities;
    const cardActions = (): PostCardActions => ({
      canAddToPlaylist: hasPermission({
        capabilities: capabilities(),
        permission: "playlists:edit-own",
      }),
      canReport: capabilities().hasMutationActor && !capabilities().suspended,
      onAddToPlaylist: (postId) => modals.openPlaylistModal(postId),
      onReport: (postId) => modals.openReportModal(postId),
      onShare: (postId) => {
        if (
          globalThis.window !== undefined &&
          globalThis.navigator?.clipboard !== undefined
        ) {
          const url = `${globalThis.window.location.origin}/posts/${postId}`;
          void globalThis.navigator.clipboard.writeText(url).then(
            () => toaster.push({ kind: "success", title: "Post link copied" }),
            () =>
              toaster.push({
                kind: "error",
                title: "Could not copy post link",
              }),
          );
        }
      },
    });

    const archive = () => buildSeriesArchive(match.data().posts);

    return (
      <div class={pageClass}>
        <header class={headerClass}>
          <div class={headerTitleWrapClass}>
            <h1 class={titleClass}>{() => match.data().title}</h1>
            <div class={badgesRowClass}>
              <Badge tone="neutral">
                {() => {
                  const count = match.data().posts.length;
                  return `${count} ${count === 1 ? "post" : "posts"}`;
                }}
              </Badge>
              {Show({
                children: () => (
                  <Badge tone="success">
                    {() => `${archive().completeCount} sequenced`}
                  </Badge>
                ),
                when: () => archive().completeCount > 0,
              })}
              {Show({
                children: () => (
                  <Badge tone="warning">
                    {() => `${archive().incompleteCount} incomplete`}
                  </Badge>
                ),
                when: () => archive().incompleteCount > 0,
              })}
              {Show({
                children: () => (
                  <Badge tone="danger">
                    {() => `${archive().conflictingCount} conflicting`}
                  </Badge>
                ),
                when: () => archive().conflictingCount > 0,
              })}
            </div>
          </div>

          <Link search={{ seriesTitle: match.data().title }} to={postsRoute}>
            <Button size="sm" variant="outline">
              Browse this series in the post feed
            </Button>
          </Link>
        </header>

        {Show({
          children: () => (
            <>
              {Show({
                children: () => (
                  <section class={sectionClass}>
                    <h2 class={sectionHeadingClass}>Episodes</h2>
                    {For({
                      children: (group) => (
                        <div class={sectionClass}>
                          <div class={groupHeaderClass}>
                            <h3 class={groupTitleClass}>{group.label}</h3>
                            <Badge tone="neutral">{group.posts.length}</Badge>
                          </div>
                          <div class={gridClass}>
                            {For({
                              children: (post) => (
                                <PostCard actions={cardActions()} post={post} />
                              ),
                              each: () => group.posts,
                              key: (post) => post.id,
                            })}
                          </div>
                        </div>
                      ),
                      each: () => archive().episodeGroups,
                      key: (group) => group.key,
                    })}
                  </section>
                ),
                when: () => archive().episodeGroups.length > 0,
              })}

              {Show({
                children: () => (
                  <section class={sectionClass}>
                    <h2 class={sectionHeadingClass}>Chapters</h2>
                    {For({
                      children: (group) => (
                        <div class={sectionClass}>
                          <div class={groupHeaderClass}>
                            <h3 class={groupTitleClass}>{group.label}</h3>
                            <Badge tone="neutral">{group.posts.length}</Badge>
                          </div>
                          <div class={gridClass}>
                            {For({
                              children: (post) => (
                                <PostCard actions={cardActions()} post={post} />
                              ),
                              each: () => group.posts,
                              key: (post) => post.id,
                            })}
                          </div>
                        </div>
                      ),
                      each: () => archive().chapterGroups,
                      key: (group) => group.key,
                    })}
                  </section>
                ),
                when: () => archive().chapterGroups.length > 0,
              })}

              {Show({
                children: () => (
                  <section class={sectionClass}>
                    <div class={groupHeaderClass}>
                      <h2 class={sectionHeadingClass}>Movies</h2>
                      <Badge tone="neutral">
                        {() => archive().moviePosts.length}
                      </Badge>
                    </div>
                    <div class={gridClass}>
                      {For({
                        children: (post) => (
                          <PostCard actions={cardActions()} post={post} />
                        ),
                        each: () => archive().moviePosts,
                        key: (post) => post.id,
                      })}
                    </div>
                  </section>
                ),
                when: () => archive().moviePosts.length > 0,
              })}

              {Show({
                children: () => (
                  <section class={sectionClass}>
                    <div class={groupHeaderClass}>
                      <h2 class={sectionHeadingClass}>Needs metadata review</h2>
                      <Badge tone="warning">
                        {() => archive().reviewItems.length}
                      </Badge>
                    </div>
                    <div class={gridClass}>
                      {For({
                        children: (item) => (
                          <div class={reviewCardWrapClass}>
                            <PostCard
                              actions={cardActions()}
                              post={item.post}
                            />
                            <p class={reviewNoteClass}>
                              <strong>
                                {item.metadata.status === "conflicting"
                                  ? "Conflicting metadata: "
                                  : "Incomplete metadata: "}
                              </strong>
                              {item.metadata.issues.join(" ")}
                            </p>
                          </div>
                        ),
                        each: () => archive().reviewItems,
                        key: (item) => item.post.id,
                      })}
                    </div>
                  </section>
                ),
                when: () => archive().reviewItems.length > 0,
              })}
            </>
          ),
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

        {modals.view}
      </div>
    );
  });

export default SeriesPage;
