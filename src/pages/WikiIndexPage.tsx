/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import { Link, type Route } from "sigil/router";
import { wikiArticleRoute, type wikiIndexRoute } from "src/app/route-defs";
import { wikiArticles, wikiCategories } from "src/lib/wiki/wiki";
import { css } from "src/styles/css";
import { EditorialShell } from "src/ui/editorial-shell";

const categoriesClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "8",
});

const categorySectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "3",
});

const categoryHeadingClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const articleListClass = css.class({
  display: "grid",
  gap: "3",
  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
});

const articleCardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
  padding: "4",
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

const articleTitleClass = css.class({
  color: "$accent-600",
  fontSize: "md",
  fontWeight: "semibold",
  _dark: {
    color: "$accent-400",
  },
});

const articleSummaryClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-400",
  },
});

export default (_match: Route.MatchHandle<typeof wikiIndexRoute>) =>
  Effect.succeed(
    <EditorialShell
      subtitle="Guides, conventions, and documentation for ViteSakuga."
      title="Wiki"
    >
      <div class={categoriesClass}>
        {wikiCategories().map((category) => (
          <section class={categorySectionClass}>
            <h2 class={categoryHeadingClass}>{category}</h2>
            <div class={articleListClass}>
              {wikiArticles
                .filter((article) => article.category === category)
                .map((article) => (
                  <Link
                    class={articleCardClass}
                    params={{ slug: article.slug }}
                    to={wikiArticleRoute}
                  >
                    <span class={articleTitleClass}>{article.title}</span>
                    <span class={articleSummaryClass}>{article.summary}</span>
                  </Link>
                ))}
            </div>
          </section>
        ))}
      </div>
    </EditorialShell>,
  );
