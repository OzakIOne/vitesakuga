/** @jsxImportSource @sigil/jsx */
import { Effect } from "effect";
import type { Route } from "sigil/router";
import type { helpRoute } from "src/app/route-defs";
import { EditorialShell } from "src/ui/editorial-shell";
import { MarkdownContent } from "src/ui/markdown";

export default (match: Route.MatchHandle<typeof helpRoute>) =>
  Effect.succeed(
    <div>
      {() => {
        const doc = match.data();
        return (
          <EditorialShell
            eyebrow="Help"
            subtitle={doc.summary}
            title={doc.title}
          >
            <MarkdownContent class="markdown-prose" content={doc.body} />
          </EditorialShell>
        );
      }}
    </div>,
  );
