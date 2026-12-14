/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { Link, type Route } from "sigil/router";
import { type wikiArticleRoute, wikiIndexRoute } from "src/app/route-defs";
import { css } from "src/styles/css";
import { EditorialShell } from "src/ui/editorial-shell";
import { MarkdownContent } from "src/ui/markdown";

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

export default (match: Route.MatchHandle<typeof wikiArticleRoute>) =>
  Effect.succeed(
    <div>
      {() => {
        const doc = match.data();
        return (
          <EditorialShell
            eyebrow="Wiki"
            meta={
              <Link class={backLinkClass} to={wikiIndexRoute}>
                ← Back to Wiki
              </Link>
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
