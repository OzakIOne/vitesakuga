import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialShell } from "src/components/EditorialShell";
import { MarkdownContent } from "src/components/MarkdownContent";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const footerLinksClass = css.class({
  marginTop: 12,
  display: "flex",
  flexWrap: "wrap",
  columnGap: 8,
  rowGap: 3,
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "$tone-200",
  paddingTop: 8,
  fontSize: "sm",
  _dark: {
    borderTopColor: "$tone-800",
  },
});

const footerLinkClass = css.class({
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

export const Route = createFileRoute("/help")({
  loader: () =>
    import("src/content/help/help.md?raw").then((m) => ({
      body: m.default,
    })),
  head: () => ({
    meta: seo({
      title: "Help · ViteSakuga",
      description:
        "Quick answers about accounts, uploads, voting, and reporting on ViteSakuga.",
    }),
  }),
  component: HelpPage,
});

function HelpPage() {
  const { body } = Route.useLoaderData();
  return (
    <EditorialShell
      description="Quick answers about using the site and fixing problems."
      eyebrow="ViteSakuga support"
      title="Help"
    >
      <MarkdownContent>{body}</MarkdownContent>
      <div className={footerLinksClass}>
        <Link className={footerLinkClass} to="/wiki">
          Browse the wiki <span aria-hidden="true">→</span>
        </Link>
        <Link className={footerLinkClass} to="/news">
          See what’s new <span aria-hidden="true">→</span>
        </Link>
      </div>
    </EditorialShell>
  );
}
