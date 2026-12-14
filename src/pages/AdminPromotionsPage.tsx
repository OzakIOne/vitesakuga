/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import type { Route } from "sigil/router";
import type { adminPromotionsRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  approvePromotion,
  fetchPromotionQueue,
  PromotionQueueSchema,
  rejectPromotion,
} from "src/lib/api/promotions";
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

const nameRowClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: "2",
});

const nameClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const metaClass = css.class({
  color: "$tone-600",
  display: "flex",
  flexWrap: "wrap",
  fontSize: "sm",
  gap: "3",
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
  padding: "6",
  _dark: {
    color: "$tone-400",
  },
});

const PromotionDecisionInputSchema = Schema.Struct({
  decision: Schema.Literals(["approve", "reject"]),
  userId: Schema.String,
});

const PromotionQueueStateSchema = Schema.Struct({
  error: Schema.NullOr(Schema.String),
  items: PromotionQueueSchema,
  loaded: Schema.Boolean,
});

export default (_match: Route.MatchHandle<typeof adminPromotionsRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;

    const queueMachine = valueMachine({
      events: {
        Failed: { message: Schema.String },
        Loaded: { items: PromotionQueueSchema },
      },
      initial: { error: null, items: [], loaded: false },
      name: "admin-promotions-queue",
      on: {
        Failed: (state, { message }) => ({
          ...state,
          error: message,
          loaded: true,
        }),
        Loaded: (_, { items }) => ({ error: null, items, loaded: true }),
      },
      schema: PromotionQueueStateSchema,
      task: {
        error: Schema.String,
        run: () =>
          fetchPromotionQueue({}).pipe(
            Effect.mapError((error) => error.message),
          ),
        success: PromotionQueueSchema,
      },
    });

    const queue = yield* useMachine(queueMachine);

    const initialPendingUserId: string | null = null;
    const decisionMachine = valueMachine({
      events: {
        ClearPending: {},
        SetPending: { userId: Schema.String },
      },
      initial: initialPendingUserId,
      name: "admin-promotions-decision",
      on: {
        ClearPending: () => null,
        SetPending: (_, { userId }) => userId,
      },
      schema: Schema.NullOr(Schema.String),
      task: {
        error: Schema.String,
        input: PromotionDecisionInputSchema,
        run: ({ input }) =>
          Effect.gen(function* () {
            if (input.decision === "approve") {
              yield* approvePromotion({ userId: input.userId });
              toaster.push({
                kind: "success",
                title: "Promotion approved",
              });
            } else {
              yield* rejectPromotion({ userId: input.userId });
              toaster.push({
                kind: "info",
                title: "Promotion rejected",
              });
            }
            const nextItems = yield* fetchPromotionQueue({});
            queue.send.Loaded({ items: nextItems });
            return input.userId;
          }).pipe(
            Effect.tapError((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Promotion action failed",
                });
              }),
            ),
            Effect.mapError((error) => error.message),
          ),
        success: Schema.String,
      },
    });

    const decision = yield* useMachine(decisionMachine);

    const loadQueue = () => {
      queue.run();
    };

    const items = () => queue.result() ?? queue.value().items;
    const loadError = () => queue.error() ?? queue.value().error;
    const isLoading = () =>
      queue.running() && !queue.value().loaded && queue.result() === undefined;

    loadQueue();

    return (
      <section class={sectionClass}>
        <div class={headerRowClass}>
          <h2 class={headingClass}>Promotion Queue</h2>
          <Button
            disabled={() => queue.running()}
            onClick={loadQueue}
            size="sm"
            variant="outline"
          >
            Refresh
          </Button>
        </div>

        <Show when={() => loadError() !== null && loadError() !== undefined}>
          <Alert status="error" title="Could not load promotion queue">
            {() => loadError() ?? ""}
          </Alert>
        </Show>

        <Show when={isLoading}>
          <div class={loadingClass}>
            <Spinner size={18} />
            <span>Loading promotion candidates...</span>
          </div>
        </Show>

        <Show when={() => !isLoading()}>
          <div class={listClass}>
            <For
              each={items}
              fallback={
                <EmptyState
                  description="No users are currently waiting for uploader promotion."
                  title="Promotion queue is empty"
                />
              }
              key={(candidate) => candidate.userId}
            >
              {(candidate) => (
                <div class={cardClass}>
                  <div class={infoClass}>
                    <div class={nameRowClass}>
                      <span class={nameClass}>{candidate.name}</span>
                      <Badge tone="accent">{candidate.totalPoints} pts</Badge>
                    </div>
                    <div class={metaClass}>
                      <span>Uploads: {candidate.activity.uploads}</span>
                      <span>Comments: {candidate.activity.comments}</span>
                      <span>
                        Likes received: {candidate.activity.likesReceived}
                      </span>
                    </div>
                  </div>
                  <div class={actionsClass}>
                    <Button
                      disabled={() => decision.running()}
                      onClick={() => {
                        decision.send.SetPending({ userId: candidate.userId });
                        decision.run({
                          decision: "approve",
                          userId: candidate.userId,
                        });
                      }}
                      size="sm"
                      variant="solid"
                    >
                      Approve
                    </Button>
                    <Button
                      disabled={() => decision.running()}
                      onClick={() => {
                        decision.send.SetPending({ userId: candidate.userId });
                        decision.run({
                          decision: "reject",
                          userId: candidate.userId,
                        });
                      }}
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
