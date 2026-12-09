import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialShell } from "src/components/EditorialShell";
import { EmptyState } from "src/components/EmptyState";
import { wikiArticles, wikiCategories } from "src/lib/wiki/wiki";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const wikiListClass = css.class({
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

const wikiCategorySectionClass = css.class({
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

const wikiCategoryHeadingClass = css.class({
  fontSize: "sm",
  fontWeight: "semibold",
  letterSpacing: "wide",
  textTransform: "uppercase",
  color: "$tone-500",
  _dark: {
    color: "$tone-400",
  },
});

const wikiArticleClass = css.class({
  marginTop: 5,
  _first: {
    marginTop: 6,
  },
});

const wikiArticleHeadingClass = css.class({
  fontSize: "2xl",
  fontWeight: "semibold",
  letterSpacing: "tight",
});

const wikiArticleTitleLinkClass = css.class({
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

const wikiArticleSummaryClass = css.class({
  marginTop: 2,
  lineHeight: "1.75rem",
  color: "$tone-600",
  _dark: {
    color: "$tone-400",
  },
});

const readArticleLinkClass = css.class({
  marginTop: 3,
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

export const Route = createFileRoute("/wiki/")({
  head: () => ({
    meta: seo({
      title: "Wiki · ViteSakuga",
      description:
        "Guides and references for using and contributing to ViteSakuga.",
    }),
  }),
  component: WikiPage,
});

function WikiPage() {
  return (
    <EditorialShell
      description="Evergreen guides about the archive and how to contribute to it."
      eyebrow="ViteSakuga knowledge base"
      title="Wiki"
    >
      {wikiArticles.length === 0 ? (
        <EmptyState
          description="Check back soon for permanent guides from ViteSakuga."
          title="No wiki articles yet"
        />
      ) : (
        <div className={wikiListClass}>
          {wikiCategories().map((category) => (
            <section
              key={category}
              aria-label={category}
              className={wikiCategorySectionClass}
            >
              <h2 className={wikiCategoryHeadingClass}>{category}</h2>
              {wikiArticles
                .filter((article) => article.category === category)
                .map((article) => (
                  <article key={article.slug} className={wikiArticleClass}>
                    <h3 className={wikiArticleHeadingClass}>
                      <Link
                        className={wikiArticleTitleLinkClass}
                        to="/wiki/$slug"
                        params={{ slug: article.slug }}
                      >
                        {article.title}
                      </Link>
                    </h3>
                    <p className={wikiArticleSummaryClass}>{article.summary}</p>
                    <Link
                      className={readArticleLinkClass}
                      to="/wiki/$slug"
                      params={{ slug: article.slug }}
                      aria-label={`Read article: ${article.title}`}
                    >
                      Read article <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                ))}
            </section>
          ))}
        </div>
      )}
    </EditorialShell>
  );
}
