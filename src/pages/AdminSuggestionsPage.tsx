/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route } from "sigil/router";
import {
  type adminSuggestionsRoute,
  postDetailRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  fetchModerationOverview,
  ModerationPendingEditRowSchema,
} from "src/lib/api/moderation";
import { approveEdit, rejectEdit } from "src/lib/api/post-edits";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge, EmptyState, Spinner } from "src/ui/feedback";

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "4",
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

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "3",
});

const cardClass = css.class({
  alignItems: "center",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: "4",
  justifyContent: "space-between",
  padding: "4",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const infoClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1",
});

const titleRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
});

const postLinkClass = css.class({
  color: "$accent-600",
  fontSize: "base",
  fontWeight: "semibold",
  textDecoration: "none",
  _hover: {
    textDecoration: "underline",
  },
  _dark: {
    color: "$accent-400",
  },
});

const metaClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const actionsClass = css.class({
  display: "flex",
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

const PendingEditsListSchema = Schema.Array(ModerationPendingEditRowSchema);

const EditDecisionInputSchema = Schema.Struct({
  decision: Schema.Literals(["approve", "reject"]),
  editId: Schema.Number,
});

export default (_match: Route.MatchHandle<typeof adminSuggestionsRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;

    const initialEdits: Schema.Schema.Type<typeof PendingEditsListSchema> = [];
    const editsMachine = valueMachine({
      events: {
        SetEdits: { edits: PendingEditsListSchema },
      },
      initial: initialEdits,
      name: "admin-suggestions-list",
      on: {
        SetEdits: (_, { edits }) => edits,
      },
      schema: PendingEditsListSchema,
      task: {
        error: Schema.String,
        run: () =>
          fetchModerationOverview({}).pipe(
            Effect.map((overview) => overview.pendingEdits),
            Effect.mapError((error) => error.message),
          ),
        success: PendingEditsListSchema,
      },
    });

    const edits = yield* useMachine(editsMachine);

    const initialEditId: number | null = null;
    const decisionMachine = valueMachine({
      events: {},
      initial: initialEditId,
      name: "admin-suggestions-decision",
      schema: Schema.NullOr(Schema.Number),
      task: {
        error: Schema.String,
        input: EditDecisionInputSchema,
        run: ({ input }) =>
          Effect.gen(function* () {
            const operationKey = `edit_${input.decision}_${input.editId}_${Date.now().toString(36)}`;
            if (input.decision === "approve") {
              const res = yield* approveEdit({
                editId: input.editId,
                operationKey,
              });
              toaster.push({
                kind: "success",
                title: res.applied
                  ? "Edit approved and applied"
                  : "Edit approval recorded",
              });
            } else {
              yield* rejectEdit({ editId: input.editId, operationKey });
              toaster.push({
                kind: "info",
                title: "Edit suggestion rejected",
              });
            }
            const refreshed = yield* fetchModerationOverview({});
            edits.send.SetEdits({ edits: refreshed.pendingEdits });
            return input.editId;
          }).pipe(
            Effect.tapError((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Suggestion review failed",
                });
              }),
            ),
            Effect.mapError((error) => error.message),
          ),
        success: Schema.Number,
      },
    });

    const decision = yield* useMachine(decisionMachine);

    edits.run();

    const pendingEdits = () => edits.result() ?? edits.value();
    const isInitialLoad = () => edits.running() && edits.result() === undefined;

    return (
      <section class={sectionClass}>
        <div class={headerRowClass}>
          <h2 class={headingClass}>Pending Edit Suggestions</h2>
          <Button
            disabled={() => edits.running()}
            onClick={() => edits.run()}
            size="sm"
            variant="outline"
          >
            Refresh
          </Button>
        </div>

        <Show when={() => edits.error() !== undefined}>
          <Alert status="error" title="Could not load edit suggestions">
            {() => edits.error() ?? ""}
          </Alert>
        </Show>

        <Show when={isInitialLoad}>
          <div class={loadingClass}>
            <Spinner size={18} />
            <span>Loading pending suggestions...</span>
          </div>
        </Show>

        <Show when={() => !isInitialLoad()}>
          <div class={listClass}>
            <For
              each={pendingEdits}
              fallback={
                <EmptyState
                  description="There are no pending post edit suggestions to review."
                  title="No pending suggestions"
                />
              }
              key={(item) => item.editId}
            >
              {(item) => (
                <div class={cardClass}>
                  <div class={infoClass}>
                    <div class={titleRowClass}>
                      <Link
                        class={postLinkClass}
                        params={{ postId: item.postId }}
                        to={postDetailRoute}
                      >
                        {item.postTitle} (#{item.postId})
                      </Link>
                      <Badge tone="accent">Edit #{item.editId}</Badge>
                      <Badge tone="neutral">{item.approvals} approval(s)</Badge>
                    </div>
                    <p class={metaClass}>
                      Suggested by {item.suggestedByName} • {item.createdAt}
                    </p>
                  </div>
                  <div class={actionsClass}>
                    <Button
                      disabled={() => decision.running()}
                      onClick={() =>
                        decision.run({
                          decision: "approve",
                          editId: item.editId,
                        })
                      }
                      size="sm"
                      variant="solid"
                    >
                      Approve
                    </Button>
                    <Button
                      disabled={() => decision.running()}
                      onClick={() =>
                        decision.run({
                          decision: "reject",
                          editId: item.editId,
                        })
                      }
                      size="sm"
                      variant="danger"
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </section>
    );
  });
