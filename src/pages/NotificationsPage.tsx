/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { Reactivity } from "effect/reactivity";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { type notificationsRoute, postDetailRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { key } from "src/lib/api/keys";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "src/lib/api/notifications";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge, EmptyState } from "src/ui/feedback";
import { formatDateUtc } from "src/utils/date-format";

const containerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginInline: "auto",
  maxWidth: "4xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "full",
});

const headerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 3,
  justifyContent: "space-between",
});

const titleGroupClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 3,
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const rowBaseClass = css.class({
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  padding: 4,
  _dark: {
    borderColor: "$tone-700",
  },
});

const rowUnreadClass = css.class({
  backgroundColor: "$accent-50",
  borderColor: "$accent-200",
  _dark: {
    backgroundColor: "$accent-950/30",
    borderColor: "$accent-800",
  },
});

const rowReadClass = css.class({
  backgroundColor: "$white",
  _dark: {
    backgroundColor: "$tone-900",
  },
});

const rowTopClass = css.class({
  alignItems: "flex-start",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
});

const messageUnreadClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const messageReadClass = css.class({
  color: "$tone-700",
  fontSize: "sm",
  fontWeight: "normal",
  _dark: {
    color: "$tone-300",
  },
});

const postLinkClass = css.class({
  color: "$accent-600",
  textDecoration: "none",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

const metaRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  fontSize: "xs",
  gap: 2,
  _dark: {
    color: "$tone-400",
  },
});

const notificationLabel = (type: string): string => {
  switch (type) {
    case "comment-mention":
      return "You were mentioned in a comment.";
    case "edit-suggestion-applied":
      return "An edit suggestion on one of your posts was applied.";
    case "edit-suggestion-approved":
      return "Your edit suggestion was approved and applied.";
    case "edit-suggestion-rejected":
      return "Your edit suggestion was rejected.";
    case "promotion-approved":
      return "Your promotion to uploader was approved.";
    case "promotion-rejected":
      return "Your promotion request was declined. Earn more points and try again.";
    default:
      return type;
  }
};

const markReadMachine = valueMachine({
  name: "notifications-mark-read",
  task: {
    error: Schema.String,
    input: Schema.Struct({ notificationId: Schema.Number }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const reactivity = yield* Reactivity.Reactivity;
        yield* markNotificationRead({
          notificationId: input.notificationId,
        }).pipe(
          Effect.mapError((error) =>
            error._tag === "AppServerError"
              ? error.message
              : "Failed to mark notification as read.",
          ),
        );
        yield* reactivity.invalidate([key("notifications")]);
      }),
    success: Schema.Void,
  },
});

const markAllReadMachine = valueMachine({
  name: "notifications-mark-all-read",
  task: {
    error: Schema.String,
    run: () =>
      Effect.gen(function* () {
        const reactivity = yield* Reactivity.Reactivity;
        const toaster = yield* ToasterService;
        yield* markAllNotificationsRead({}).pipe(
          Effect.mapError((error) =>
            error._tag === "AppServerError"
              ? error.message
              : "Failed to mark notifications as read.",
          ),
        );
        yield* reactivity.invalidate([key("notifications")]);
        toaster.push({
          kind: "success",
          title: "All notifications marked as read",
        });
      }),
    success: Schema.Void,
  },
});

export default function NotificationsPage(
  match: Route.MatchHandle<typeof notificationsRoute>,
) {
  return Effect.gen(function* () {
    const markRead = yield* useMachine(markReadMachine);
    const markAll = yield* useMachine(markAllReadMachine);

    const rows = () => match.data();
    const canMutate = () => match.context().capabilities.hasMutationActor;
    const unreadCount = () =>
      rows().filter((row) => row.readAt === null).length;

    const actionError = () => markRead.error() ?? markAll.error();

    return (
      <section class={containerClass}>
        <header class={headerRowClass}>
          <div class={titleGroupClass}>
            <h1 class={titleClass}>Notifications</h1>
            <Show when={() => unreadCount() > 0}>
              {() => (
                <Badge tone="accent">{() => `${unreadCount()} unread`}</Badge>
              )}
            </Show>
          </div>

          <Show when={() => canMutate() && unreadCount() > 0}>
            {() => (
              <Button
                disabled={markAll.running}
                onClick={() => markAll.run()}
                size="sm"
                variant="outline"
              >
                {() =>
                  markAll.running()
                    ? "Marking..."
                    : `Mark all read (${unreadCount()})`
                }
              </Button>
            )}
          </Show>
        </header>

        <Show when={() => actionError() !== undefined}>
          {() => (
            <Alert status="error" title="Action Failed">
              {() => actionError() ?? ""}
            </Alert>
          )}
        </Show>

        <Show
          fallback={
            <div class={listClass}>
              <For each={rows} key={(row) => row.id}>
                {(row) => {
                  const isUnread = row.readAt === null;
                  const label = notificationLabel(row.type);
                  return (
                    <article
                      class={[
                        rowBaseClass,
                        isUnread ? rowUnreadClass : rowReadClass,
                      ]}
                    >
                      <div class={rowTopClass}>
                        <div>
                          {row.postId !== null ? (
                            <Link
                              class={postLinkClass}
                              params={{ postId: row.postId }}
                              to={postDetailRoute}
                            >
                              <span
                                class={
                                  isUnread
                                    ? messageUnreadClass
                                    : messageReadClass
                                }
                              >
                                {label}
                              </span>
                            </Link>
                          ) : (
                            <span
                              class={
                                isUnread ? messageUnreadClass : messageReadClass
                              }
                            >
                              {label}
                            </span>
                          )}
                        </div>

                        <Show when={() => canMutate() && isUnread}>
                          {() => (
                            <Button
                              disabled={markRead.running}
                              onClick={() =>
                                markRead.run({ notificationId: row.id })
                              }
                              size="xs"
                              variant="ghost"
                            >
                              Mark as read
                            </Button>
                          )}
                        </Show>
                      </div>

                      <div class={metaRowClass}>
                        <span>{formatDateUtc(row.createdAt)}</span>
                        {isUnread && <Badge tone="accent">Unread</Badge>}
                      </div>
                    </article>
                  );
                }}
              </For>
            </div>
          }
          when={() => rows().length === 0}
        >
          {() => (
            <EmptyState
              description="When someone mentions you or reviews your submissions, notifications will appear here."
              title="No notifications yet"
            />
          )}
        </Show>
      </section>
    );
  });
}
