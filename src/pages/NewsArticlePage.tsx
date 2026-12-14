/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { Link, type Route } from "sigil/router";
import { type newsArticleRoute, newsIndexRoute } from "src/app/route-defs";
import { formatNewsDate } from "src/lib/news/news";
import { css } from "src/styles/css";
import { EditorialShell } from "src/ui/editorial-shell";
import { MarkdownContent } from "src/ui/markdown";

const metaRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
});

const backLinkClass = css.class({
  color: "$accent-600",
  fontSize: "sm",
  fontWeight: "medium",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

const dateClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

export default (match: Route.MatchHandle<typeof newsArticleRoute>) =>
  Effect.succeed(
    <div>
      {() => {
        const doc = match.data();
        return (
          <EditorialShell
            eyebrow="News"
            meta={
              <div class={metaRowClass}>
                <Link class={backLinkClass} to={newsIndexRoute}>
                  ← Back to News
                </Link>
                {doc.date !== undefined && (
                  <time class={dateClass} dateTime={doc.date}>
                    {formatNewsDate(doc.date)}
                  </time>
                )}
              </div>
            }
            subtitle={doc.summary}
            title={doc.title}
          >
            <MarkdownContent class="markdown-prose" content={doc.body} />
          </EditorialShell>
        );
      }}
    </div>,
  );
