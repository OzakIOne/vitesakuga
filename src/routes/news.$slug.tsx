import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { EditorialShell } from "src/components/EditorialShell";
import { MarkdownContent } from "src/components/MarkdownContent";
import { formatNewsDate, newsPosts } from "src/lib/news/news";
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

const allNewsLinkClass = css.class({
  fontSize: "sm",
  color: "$accent-600",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

export const Route = createFileRoute("/news/$slug")({
  loader: async ({ params }) => {
    const post = newsPosts.find((entry) => entry.slug === params.slug);
    if (!post) throw notFound();
    const { loadBody, ...metadata } = post;
    return { ...metadata, body: await loadBody() };
  },
  head: ({ loaderData }) => ({
    meta: seo({
      title: loaderData
        ? `${loaderData.title} · ViteSakuga`
        : "Update not found · ViteSakuga",
      description:
        loaderData?.summary ?? "This ViteSakuga update could not be found.",
    }),
  }),
  notFoundComponent: NewsNotFound,
  component: NewsArticle,
});

function NewsNotFound() {
  return (
    <div className={notFoundContainerClass}>
      <h1 className={notFoundHeadingClass}>Update not found</h1>
      <p className={notFoundBodyClass}>
        This update doesn’t exist or is no longer published.
      </p>
      <Link className={notFoundBackLinkClass} to="/news">
        Back to news
      </Link>
    </div>
  );
}

function NewsArticle() {
  const post = Route.useLoaderData();
  return (
    <EditorialShell
      description={post.summary}
      eyebrow={`ViteSakuga update · ${formatNewsDate(post.date)}`}
      title={post.title}
    >
      <Link className={allNewsLinkClass} to="/news">
        <span aria-hidden="true">← </span>All news
      </Link>
      <MarkdownContent>{post.body}</MarkdownContent>
    </EditorialShell>
  );
}
