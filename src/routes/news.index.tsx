import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialShell } from "src/components/EditorialShell";
import { EmptyState } from "src/components/EmptyState";
import { formatNewsDate, newsPosts } from "src/lib/news/news";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const newsListClass = css.class({
  borderTopWidth: "1px",
  borderBottomWidth: "1px",
  borderTopStyle: "solid",
  borderBottomStyle: "solid",
  borderTopColor: "$tone-200",
  borderBottomColor: "$tone-200",
  _dark: {
    borderTopColor: "$tone-800",
    borderBottomColor: "$tone-800",
  },
});

const newsArticleClass = css.class({
  paddingBlock: 8,
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "$tone-200",
  _dark: {
    borderTopColor: "$tone-800",
  },
  _first: {
    borderTopWidth: 0,
  },
});

const newsDateClass = css.class({
  fontSize: "sm",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

const newsTitleHeadingClass = css.class({
  marginTop: 3,
  fontSize: "2xl",
  fontWeight: "semibold",
  letterSpacing: "tight",
});

const newsTitleLinkClass = css.class({
  borderRadius: "sm",
  _hover: {
    color: "$accent-600",
  },
  _dark: {
    _hover: {
      color: "$accent-400",
    },
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
    outlineOffset: 1,
  },
});

const newsSummaryClass = css.class({
  marginTop: 3,
  lineHeight: "1.75rem",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

const readUpdateLinkClass = css.class({
  marginTop: 5,
  display: "inline-block",
  borderRadius: "sm",
  fontSize: "sm",
  fontWeight: "medium",
  color: "$accent-600",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
    outlineOffset: 1,
  },
});

export const Route = createFileRoute("/news/")({
  head: () => ({
    meta: seo({
      title: "News · ViteSakuga",
      description: "New features, improvements, and fixes from ViteSakuga.",
    }),
  }),
  component: NewsPage,
});

function NewsPage() {
  return (
    <EditorialShell
      description="What’s new, what’s better, and what’s fixed."
      eyebrow="ViteSakuga updates"
      title="News"
    >
      {newsPosts.length === 0 ? (
        <EmptyState
          description="Check back soon for news from ViteSakuga."
          title="No updates yet"
        />
      ) : (
        <div className={newsListClass}>
          {newsPosts.map((post) => (
            <article key={post.slug} className={newsArticleClass}>
              <time dateTime={post.date} className={newsDateClass}>
                {formatNewsDate(post.date)}
              </time>
              <h2 className={newsTitleHeadingClass}>
                <Link
                  className={newsTitleLinkClass}
                  to="/news/$slug"
                  params={{ slug: post.slug }}
                >
                  {post.title}
                </Link>
              </h2>
              <p className={newsSummaryClass}>{post.summary}</p>
              <Link
                className={readUpdateLinkClass}
                to="/news/$slug"
                params={{ slug: post.slug }}
                aria-label={`Read update: ${post.title}`}
              >
                Read update <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      )}
    </EditorialShell>
  );
}
