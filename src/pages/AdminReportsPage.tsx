/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import { type adminReportsRoute, postDetailRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  AccountModerationEventsSchema,
  fetchAccountModerationEvents,
  fetchModerationOverview,
  ModerationOverviewSchema,
  suspendUser,
  unsuspendUser,
} from "src/lib/api/moderation";
import { hasPermission } from "src/lib/auth/capabilities";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge, EmptyState, Spinner } from "src/ui/feedback";
import { Field, Input, Textarea } from "src/ui/field";

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
});

const headerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "space-between",
  gap: "4",
});

const headingClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const subheadingClass = css.class({
  color: "$tone-900",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const panelClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "4",
  padding: "4",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "3",
});

const itemCardClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
  padding: "3.5",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
  },
});

const rowHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
  justifyContent: "space-between",
});

const postLinkClass = css.class({
  color: "$accent-600",
  fontWeight: "semibold",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

const metaTextClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const bodyTextClass = css.class({
  color: "$tone-800",
  fontSize: "sm",
  _dark: {
    color: "$tone-200",
  },
});

const actionsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
});

const loadingClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "flex",
  gap: "2",
  padding: "4",
  _dark: {
    color: "$tone-400",
  },
});

const ReportsDataSchema = Schema.Struct({
  events: AccountModerationEventsSchema,
  overview: ModerationOverviewSchema,
});

const SuspendFormSchema = Schema.Struct({
  reason: Schema.String,
  userId: Schema.String,
});

const AccountActionInputSchema = Schema.Struct({
  kind: Schema.Literals(["suspend", "unsuspend"]),
  reason: Schema.String,
  userId: Schema.String,
});

const badgeToneForKind = (
  kind: "role-changed" | "suspended" | "unsuspended",
) => {
  if (kind === "suspended") return "danger" as const;
  if (kind === "unsuspended") return "success" as const;
  return "accent" as const;
};

export default (match: Route.MatchHandle<typeof adminReportsRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;
    const canSuspend = () =>
      hasPermission({
        capabilities: match.context().capabilities,
        permission: "users:suspend",
      });

    const dataMachine = valueMachine({
      events: {
        SetData: { data: ReportsDataSchema },
      },
      initial: {
        events: [],
        overview: { pendingEdits: [], reports: [] },
      },
      name: "admin-reports-data",
      on: {
        SetData: (_, { data }) => data,
      },
      schema: ReportsDataSchema,
      task: {
        error: Schema.String,
        run: () =>
          Effect.all(
            {
              events: fetchAccountModerationEvents({}),
              overview: fetchModerationOverview({}),
            },
            { concurrency: "unbounded" },
          ).pipe(Effect.mapError((error) => error.message)),
        success: ReportsDataSchema,
      },
    });

    const data = yield* useMachine(dataMachine);

    const formMachine = valueMachine({
      events: {
        Reset: {},
        SetReason: { reason: Schema.String },
        SetUserId: { userId: Schema.String },
      },
      initial: { reason: "", userId: "" },
      name: "admin-reports-suspend-form",
      on: {
        Reset: () => ({ reason: "", userId: "" }),
        SetReason: (state, { reason }) => ({ ...state, reason }),
        SetUserId: (state, { userId }) => ({ ...state, userId }),
      },
      schema: SuspendFormSchema,
    });

    const form = yield* useMachine(formMachine);

    const initialActionUserId: string | null = null;
    const actionMachine = valueMachine({
      events: {},
      initial: initialActionUserId,
      name: "admin-reports-account-action",
      schema: Schema.NullOr(Schema.String),
      task: {
        error: Schema.String,
        input: AccountActionInputSchema,
        run: ({ input }) =>
          Effect.gen(function* () {
            if (input.kind === "suspend") {
              yield* suspendUser({
                reason: input.reason.trim(),
                userId: input.userId.trim(),
              });
              toaster.push({
                kind: "warning",
                title: "Account suspended",
              });
            } else {
              yield* unsuspendUser({ userId: input.userId.trim() });
              toaster.push({
                kind: "success",
                title: "Account unsuspended",
              });
            }
            form.send.Reset();
            const refreshed = yield* Effect.all(
              {
                events: fetchAccountModerationEvents({}),
                overview: fetchModerationOverview({}),
              },
              { concurrency: "unbounded" },
            );
            data.send.SetData({ data: refreshed });
            return input.userId;
          }).pipe(
            Effect.tapError((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Account action failed",
                });
              }),
            ),
            Effect.mapError((error) => error.message),
          ),
        success: Schema.String,
      },
    });

    const action = yield* useMachine(actionMachine);

    const currentData = () => data.result() ?? data.value();
    const reports = () => currentData().overview.reports;
    const events = () => currentData().events;
    const isInitialLoad = () => data.running() && data.result() === undefined;

    data.run();

    const handleSuspend = () => {
      const { userId, reason } = form.value();
      if (userId.trim().length === 0 || reason.trim().length < 3) {
        toaster.push({
          description:
            "Provide a user ID and a reason of at least 3 characters.",
          kind: "error",
          title: "Missing suspension details",
        });
        return;
      }
      action.run({ kind: "suspend", reason, userId });
    };

    const handleUnsuspend = () => {
      const { userId } = form.value();
      if (userId.trim().length === 0) {
        toaster.push({
          description: "Provide the user ID to unsuspend.",
          kind: "error",
          title: "Missing user ID",
        });
        return;
      }
      action.run({ kind: "unsuspend", reason: "", userId });
    };

    return (
      <section class={sectionClass}>
        <div class={headerRowClass}>
          <h2 class={headingClass}>Reports & Account Moderation</h2>
          <Button
            disabled={() => data.running()}
            onClick={() => data.run()}
            size="sm"
            variant="outline"
          >
            Refresh
          </Button>
        </div>

        <Show when={() => data.error() !== undefined}>
          <Alert status="error" title="Could not load moderation data">
            {() => data.error() ?? ""}
          </Alert>
        </Show>

        <Show when={canSuspend}>
          <div class={panelClass}>
            <h3 class={subheadingClass}>Suspend / Unsuspend Account</h3>
            <Field htmlFor="mod-user-id" label="Target User ID" required>
              <Input
                disabled={() => action.running()}
                id="mod-user-id"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetUserId({ userId: event.currentTarget.value });
                  }
                }}
                placeholder="User ID"
                value={() => form.value().userId}
              />
            </Field>
            <Field
              helper="Required for suspending (3–500 characters)."
              htmlFor="mod-reason"
              label="Reason"
            >
              <Textarea
                disabled={() => action.running()}
                id="mod-reason"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLTextAreaElement) {
                    form.send.SetReason({ reason: event.currentTarget.value });
                  }
                }}
                placeholder="Reason for suspension..."
                rows={3}
                value={() => form.value().reason}
              />
            </Field>
            <div class={actionsRowClass}>
              <Button
                disabled={() => action.running()}
                onClick={handleSuspend}
                size="sm"
                variant="danger"
              >
                Suspend User
              </Button>
              <Button
                disabled={() => action.running()}
                onClick={handleUnsuspend}
                size="sm"
                variant="outline"
              >
                Unsuspend User
              </Button>
            </div>
          </div>
        </Show>

        <Show when={isInitialLoad}>
          <div class={loadingClass}>
            <Spinner size={18} />
            <span>Loading moderation reports...</span>
          </div>
        </Show>

        <Show when={() => !isInitialLoad()}>
          <div class={panelClass}>
            <h3 class={subheadingClass}>Post Reports</h3>
            <div class={listClass}>
              <For
                each={reports}
                fallback={
                  <EmptyState
                    description="No post reports are pending review."
                    title="No reports"
                  />
                }
                key={(report) =>
                  `${report.postId}-${report.reporterName}-${report.createdAt}`
                }
              >
                {(report) => (
                  <div class={itemCardClass}>
                    <div class={rowHeaderClass}>
                      <Link
                        class={postLinkClass}
                        params={{ postId: report.postId }}
                        to={postDetailRoute}
                      >
                        {report.postTitle} (#{report.postId})
                      </Link>
                      <span class={metaTextClass}>
                        Reported by {report.reporterName} • {report.createdAt}
                      </span>
                    </div>
                    <p class={bodyTextClass}>{report.reason}</p>
                  </div>
                )}
              </For>
            </div>
          </div>

          <div class={panelClass}>
            <h3 class={subheadingClass}>Account Moderation Events</h3>
            <div class={listClass}>
              <For
                each={events}
                fallback={
                  <EmptyState
                    description="No account moderation actions recorded yet."
                    title="No moderation events"
                  />
                }
                key={(event) => event.id}
              >
                {(event) => (
                  <div class={itemCardClass}>
                    <div class={rowHeaderClass}>
                      <div class={actionsRowClass}>
                        <Badge tone={badgeToneForKind(event.kind)}>
                          {event.kind}
                        </Badge>
                        <span class={bodyTextClass}>
                          {event.targetName ??
                            event.targetUserId ??
                            "Unknown user"}
                        </span>
                      </div>
                      <span class={metaTextClass}>
                        by {event.actorName ?? event.actorUserId ?? "System"} •{" "}
                        {event.createdAt}
                      </span>
                    </div>
                    {event.previousRole !== null && event.newRole !== null && (
                      <p class={metaTextClass}>
                        Role: {event.previousRole} → {event.newRole}
                      </p>
                    )}
                    {event.reason !== null && event.reason.length > 0 && (
                      <p class={bodyTextClass}>{event.reason}</p>
                    )}
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </section>
    );
  });
