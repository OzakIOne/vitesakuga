/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { Link, type Route } from "sigil/router";
import { newsArticleRoute, type newsIndexRoute } from "src/app/route-defs";
import { formatNewsDate, newsPosts } from "src/lib/news/news";
import { css } from "src/styles/css";
import { EditorialShell } from "src/ui/editorial-shell";

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "4",
});

const cardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
  padding: "5",
  textDecoration: "none",
  transitionDuration: "fast",
  transitionProperty: "colors",
  _hover: {
    borderColor: "$accent-500",
  },
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
    _hover: {
      borderColor: "$accent-400",
    },
  },
});

const dateClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  fontWeight: "medium",
  _dark: {
    color: "$tone-400",
  },
});

const titleClass = css.class({
  color: "$accent-600",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$accent-400",
  },
});

const summaryClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-400",
  },
});

export default (_match: Route.MatchHandle<typeof newsIndexRoute>) =>
  Effect.succeed(
    <EditorialShell
      subtitle="Release notes, announcements, and platform updates."
      title="News"
    >
      <div class={listClass}>
        {newsPosts.map((post) => (
          <Link
            class={cardClass}
            params={{ slug: post.slug }}
            to={newsArticleRoute}
          >
            <time class={dateClass} dateTime={post.date}>
              {formatNewsDate(post.date)}
            </time>
            <span class={titleClass}>{post.title}</span>
            <span class={summaryClass}>{post.summary}</span>
          </Link>
        ))}
      </div>
    </EditorialShell>,
  );
