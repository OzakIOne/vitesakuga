import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { EditorialShell } from "src/components/EditorialShell";
import { MarkdownContent } from "src/components/MarkdownContent";
import { findWikiArticle } from "src/lib/wiki/wiki";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const notFoundContainerClass = css.class({
  marginInline: "auto",
  maxWidth: "3xl",
  paddingInline: 5,
  paddingBlock: 12,
});

const notFoundHeadingClass = css.class({
  fontSize: "3xl",
  fontWeight: "bold",
});

const notFoundBodyClass = css.class({
  marginBlock: 4,
});

const notFoundBackLinkClass = css.class({
  color: "$accent-600",
  textDecoration: "underline",
  _dark: {
    color: "$accent-400",
  },
});

const allWikiLinkClass = css.class({
  fontSize: "sm",
  color: "$accent-600",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

export const Route = createFileRoute("/wiki/$slug")({
  loader: async ({ params }) => {
    const article = findWikiArticle(params.slug);
    if (!article) throw notFound();
    const { loadBody, ...metadata } = article;
    return { ...metadata, body: await loadBody() };
  },
  head: ({ loaderData }) => ({
    meta: seo({
      title: loaderData
        ? `${loaderData.title} · ViteSakuga`
        : "Article not found · ViteSakuga",
      description:
        loaderData?.summary ??
        "This ViteSakuga wiki article could not be found.",
    }),
  }),
  notFoundComponent: WikiNotFound,
  component: WikiArticlePage,
});

function WikiNotFound() {
  return (
    <div className={notFoundContainerClass}>
      <h1 className={notFoundHeadingClass}>Article not found</h1>
      <p className={notFoundBodyClass}>
        This article doesn’t exist or is no longer published.
      </p>
      <Link className={notFoundBackLinkClass} to="/wiki">
        Back to the wiki
      </Link>
    </div>
  );
}

function WikiArticlePage() {
  const article = Route.useLoaderData();
  return (
    <EditorialShell
      description={article.summary}
      eyebrow={`ViteSakuga knowledge base · ${article.category}`}
      title={article.title}
    >
      <Link className={allWikiLinkClass} to="/wiki">
        <span aria-hidden="true">← </span>All wiki articles
      </Link>
      <MarkdownContent>{article.body}</MarkdownContent>
    </EditorialShell>
  );
}
