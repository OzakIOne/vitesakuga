/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import type { Route } from "sigil/router";
import type { adminStorageRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import {
  GcPreviewResultSchema,
  GcRunResultSchema,
  previewGc,
  runGc,
} from "src/lib/api/videos";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge, EmptyState, Spinner } from "src/ui/feedback";
import { DialogModal } from "src/ui/overlay";

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "5",
});

const headerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
  justifyContent: "space-between",
});

const headingClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const actionsClass = css.class({
  display: "flex",
  gap: "2",
});

const statsGridClass = css.class({
  display: "grid",
  gap: "4",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
});

const statCardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "1",
  padding: "4",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const statLabelClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  fontWeight: "medium",
  _dark: {
    color: "$tone-400",
  },
});

const statValueClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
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
  gap: "3",
  padding: "4",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const panelTitleClass = css.class({
  color: "$tone-900",
  fontSize: "base",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const keyListClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
  maxHeight: "64",
  overflowY: "auto",
});

const keyItemClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-800",
  fontFamily: "mono",
  fontSize: "xs",
  paddingBlock: "1.5",
  paddingInline: "2.5",
  wordBreak: "break-all",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
    color: "$tone-200",
  },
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

const modalTextClass = css.class({
  color: "$tone-700",
  fontSize: "sm",
  _dark: {
    color: "$tone-300",
  },
});

const modalFooterClass = css.class({
  display: "flex",
  gap: "2",
  justifyContent: "flex-end",
});

export default (_match: Route.MatchHandle<typeof adminStorageRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;

    const previewMachine = valueMachine({
      events: {
        SetPreview: { preview: GcPreviewResultSchema },
      },
      initial: { orphanKeys: [], purgeableRevisions: [] },
      name: "admin-storage-gc-preview",
      on: {
        SetPreview: (_, { preview }) => preview,
      },
      schema: GcPreviewResultSchema,
      task: {
        error: Schema.String,
        run: () =>
          previewGc({}).pipe(Effect.mapError((error) => error.message)),
        success: GcPreviewResultSchema,
      },
    });

    const preview = yield* useMachine(previewMachine);

    const confirmModalMachine = valueMachine({
      events: {
        Close: {},
        Open: {},
      },
      initial: false,
      name: "admin-storage-gc-confirm",
      on: {
        Close: () => false,
        Open: () => true,
      },
      schema: Schema.Boolean,
    });

    const confirmModal = yield* useMachine(confirmModalMachine);

    const initialGcResult: Schema.Schema.Type<typeof GcRunResultSchema> | null =
      null;
    const runGcMachine = valueMachine({
      events: {},
      initial: initialGcResult,
      name: "admin-storage-gc-run",
      schema: Schema.NullOr(GcRunResultSchema),
      task: {
        error: Schema.String,
        run: () =>
          Effect.gen(function* () {
            const result = yield* runGc({});
            confirmModal.send.Close();
            toaster.push({
              description: `Deleted ${result.deletedKeys} orphan keys and purged ${result.purgedRevisions} revisions.`,
              kind: "success",
              title: "Garbage collection complete",
            });
            const nextPreview = yield* previewGc({});
            preview.send.SetPreview({ preview: nextPreview });
            return result;
          }).pipe(
            Effect.tapError((error) =>
              Effect.sync(() => {
                confirmModal.send.Close();
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Garbage collection failed",
                });
              }),
            ),
            Effect.mapError((error) => error.message),
          ),
        success: GcRunResultSchema,
      },
    });

    const gcRunner = yield* useMachine(runGcMachine);

    preview.run();

    const currentPreview = () => preview.result() ?? preview.value();
    const orphanKeys = () => currentPreview().orphanKeys;
    const purgeableRevisions = () => currentPreview().purgeableRevisions;
    const totalPending = () =>
      orphanKeys().length + purgeableRevisions().length;
    const isInitialLoad = () =>
      preview.running() && preview.result() === undefined;

    return (
      <section class={sectionClass}>
        <div class={headerRowClass}>
          <h2 class={headingClass}>Storage Maintenance & GC</h2>
          <div class={actionsClass}>
            <Button
              disabled={() => preview.running() || gcRunner.running()}
              onClick={() => preview.run()}
              size="sm"
              variant="outline"
            >
              Preview GC
            </Button>
            <Button
              disabled={() =>
                preview.running() || gcRunner.running() || totalPending() === 0
              }
              onClick={() => confirmModal.send.Open()}
              size="sm"
              variant="danger"
            >
              Run GC
            </Button>
          </div>
        </div>

        <Show when={() => preview.error() !== undefined}>
          <Alert status="error" title="Could not preview garbage collection">
            {() => preview.error() ?? ""}
          </Alert>
        </Show>

        <Show when={() => gcRunner.result() !== undefined}>
          <Alert status="success" title="Last GC run completed">
            {() => {
              const res = gcRunner.result();
              if (res === undefined) return "";
              return `Deleted ${res.deletedKeys} orphan storage key(s) and purged ${res.purgedRevisions} expired video revision(s).`;
            }}
          </Alert>
        </Show>

        <Show when={isInitialLoad}>
          <div class={loadingClass}>
            <Spinner size={18} />
            <span>Scanning storage for orphans and expired revisions...</span>
          </div>
        </Show>

        <Show when={() => !isInitialLoad()}>
          <div class={statsGridClass}>
            <div class={statCardClass}>
              <span class={statLabelClass}>Orphan R2 Objects</span>
              <span class={statValueClass}>{() => orphanKeys().length}</span>
            </div>
            <div class={statCardClass}>
              <span class={statLabelClass}>Purgeable Video Revisions</span>
              <span class={statValueClass}>
                {() => purgeableRevisions().length}
              </span>
            </div>
          </div>

          <div class={panelClass}>
            <div class={headerRowClass}>
              <h3 class={panelTitleClass}>Orphan Storage Keys</h3>
              <Badge tone="neutral">{() => orphanKeys().length}</Badge>
            </div>
            <div class={keyListClass}>
              <For
                each={orphanKeys}
                fallback={
                  <EmptyState
                    description="No unreferenced objects detected in storage."
                    title="No orphan keys"
                  />
                }
                key={(key) => key}
              >
                {(key) => <div class={keyItemClass}>{key}</div>}
              </For>
            </div>
          </div>

          <div class={panelClass}>
            <div class={headerRowClass}>
              <h3 class={panelTitleClass}>Purgeable Video Revisions</h3>
              <Badge tone="neutral">{() => purgeableRevisions().length}</Badge>
            </div>
            <div class={keyListClass}>
              <For
                each={purgeableRevisions}
                fallback={
                  <EmptyState
                    description="No expired video revisions waiting to be purged."
                    title="No purgeable revisions"
                  />
                }
                key={(rev) => rev.id}
              >
                {(rev) => (
                  <div class={keyItemClass}>
                    #{rev.id} • post #{rev.postId} • {rev.videoKey} (replaced by{" "}
                    {rev.replacedBy} on {rev.createdAt})
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        <DialogModal
          onClose={() => confirmModal.send.Close()}
          open={confirmModal.value}
          title="Confirm Garbage Collection"
        >
          <p class={modalTextClass}>
            {() =>
              `This will permanently delete ${orphanKeys().length} orphan storage key(s) and purge ${purgeableRevisions().length} expired video revision(s). This action cannot be undone.`
            }
          </p>
          <div class={modalFooterClass}>
            <Button
              disabled={() => gcRunner.running()}
              onClick={() => confirmModal.send.Close()}
              size="sm"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={() => gcRunner.running()}
              onClick={() => gcRunner.run()}
              size="sm"
              variant="danger"
            >
              {() => (gcRunner.running() ? "Running..." : "Confirm & Run GC")}
            </Button>
          </div>
        </DialogModal>
      </section>
    );
  });
