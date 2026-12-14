/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import type { Route } from "sigil/router";
import { onCleanup } from "sigil/signal";
import type { convertRoute } from "src/app/route-defs";
import {
  type BoundaryPolicy,
  type ConvertMachineLogic,
  convertMachine,
  type CopyMode,
  DEFAULT_COPY_OPTIONS,
  DEFAULT_VIDEO_QUALITY,
  getVideoQualityRange,
  isPassthroughCompatible,
  SUPPORTED_OUTPUTS,
} from "src/features/convert/convert-machine";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, Badge } from "src/ui/feedback";
import { Field, Select } from "src/ui/field";
import { createActor } from "xstate";

const containerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "6",
  marginInline: "auto",
  maxWidth: "3xl",
  paddingBlock: "8",
  paddingInline: "4",
  width: "full",
});

const headerClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "1.5",
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  _dark: {
    color: "$tone-50",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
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
  gap: "5",
  padding: "6",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const fileInputClass = css.class({
  color: "$tone-700",
  fontSize: "sm",
  width: "full",
  _dark: {
    color: "$tone-300",
  },
});

const metaBadgesClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: "2",
});

const twoColGridClass = css.class({
  display: "grid",
  gap: "4",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
});

const progressTrackClass = css.class({
  backgroundColor: "$tone-200",
  borderRadius: "full",
  height: "3",
  overflow: "hidden",
  width: "full",
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const progressFillClass = css.class({
  backgroundColor: "$accent-600",
  height: "full",
  transitionDuration: "fast",
  transitionProperty: "all",
  _dark: {
    backgroundColor: "$accent-500",
  },
});

const actionsRowClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
});

const downloadLinkClass = css.class({
  alignItems: "center",
  backgroundColor: "$success-600",
  borderRadius: "md",
  color: "$white",
  display: "inline-flex",
  fontSize: "sm",
  fontWeight: "medium",
  height: "10",
  paddingInline: "4",
  textDecoration: "none",
  _hover: {
    backgroundColor: "$success-700",
  },
});

const helperTextClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const nativeInputClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-300",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  fontSize: "sm",
  minHeight: "10",
  paddingBlock: "2",
  paddingInline: "3",
  width: "full",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-700",
    color: "$tone-50",
  },
});

const CopyModeSchema = Schema.Literals(["preferred", "forced"]);
const BoundaryPolicySchema = Schema.Literals(["expand", "shrink"]);
const ConvertStatusSchema = Schema.Literals([
  "idle",
  "ready",
  "converting",
  "success",
  "error",
]);

const ConvertViewStateSchema = Schema.Struct({
  boundaryPolicy: BoundaryPolicySchema,
  convertedName: Schema.String,
  copyMode: CopyModeSchema,
  downloadUrl: Schema.NullOr(Schema.String),
  duration: Schema.NullOr(Schema.Number),
  error: Schema.NullOr(Schema.String),
  fileName: Schema.NullOr(Schema.String),
  fileSize: Schema.NullOr(Schema.Number),
  inputAudioCodec: Schema.NullOr(Schema.String),
  inputVideoCodec: Schema.NullOr(Schema.String),
  outputIndex: Schema.Number,
  progress: Schema.Number,
  shiftTolerance: Schema.Number,
  status: ConvertStatusSchema,
  trimEnd: Schema.Number,
  trimStart: Schema.Number,
  videoQuality: Schema.Number,
});

type ConvertViewState = Schema.Schema.Type<typeof ConvertViewStateSchema>;

const initialViewState: ConvertViewState = {
  boundaryPolicy: DEFAULT_COPY_OPTIONS.boundaryPolicy,
  convertedName: "",
  copyMode: DEFAULT_COPY_OPTIONS.mode,
  downloadUrl: null,
  duration: null,
  error: null,
  fileName: null,
  fileSize: null,
  inputAudioCodec: null,
  inputVideoCodec: null,
  outputIndex: -1,
  progress: 0,
  shiftTolerance: DEFAULT_COPY_OPTIONS.shiftTolerance,
  status: "idle",
  trimEnd: 0,
  trimStart: 0,
  videoQuality: DEFAULT_VIDEO_QUALITY,
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default (_match: Route.MatchHandle<typeof convertRoute>) =>
  Effect.gen(function* () {
    const bridgeMachine = valueMachine({
      events: {
        Sync: { snapshot: ConvertViewStateSchema },
      },
      initial: initialViewState,
      name: "video-convert-bridge",
      on: {
        Sync: (_, { snapshot }) => snapshot,
      },
      schema: ConvertViewStateSchema,
    });

    const bridge = yield* useMachine(bridgeMachine);

    // SAFETY: `ConvertMachineLogic` narrows XState's `validator` variance so
    // `convertMachine` satisfies `createActor` under `exactOptionalPropertyTypes`.
    const actor = createActor(convertMachine as ConvertMachineLogic);

    const syncFromActor = () => {
      const snap = actor.getSnapshot();
      const ctx = snap.context;
      const outputIndex =
        ctx.output === null
          ? -1
          : SUPPORTED_OUTPUTS.findIndex(
              (item) => item.label === ctx.output?.label,
            );
      const decodedStatus = Schema.decodeUnknownOption(ConvertStatusSchema)(
        snap.value,
      );
      bridge.send.Sync({
        snapshot: {
          boundaryPolicy: ctx.boundaryPolicy,
          convertedName: ctx.convertedName,
          copyMode: ctx.copyMode,
          downloadUrl: ctx.downloadUrl,
          duration: ctx.duration,
          error: ctx.error,
          fileName: ctx.file?.name ?? null,
          fileSize: ctx.file?.size ?? null,
          inputAudioCodec: ctx.inputAudioCodec,
          inputVideoCodec: ctx.inputVideoCodec,
          outputIndex,
          progress: ctx.progress,
          shiftTolerance: ctx.shiftTolerance,
          status: decodedStatus._tag === "Some" ? decodedStatus.value : "idle",
          trimEnd: ctx.trimEnd,
          trimStart: ctx.trimStart,
          videoQuality: ctx.videoQuality,
        },
      });
    };

    const subscription = actor.subscribe(() => {
      syncFromActor();
    });
    actor.start();
    syncFromActor();

    onCleanup(() => {
      subscription.unsubscribe();
      actor.stop();
    });

    const state = bridge.value;
    const isConverting = () => state().status === "converting";
    const selectedOutput = () => {
      const idx = state().outputIndex;
      return idx >= 0 ? SUPPORTED_OUTPUTS[idx] : undefined;
    };
    const isTranscode = () => selectedOutput()?.videoCodec !== undefined;
    const canConvert = () =>
      state().fileName !== null &&
      selectedOutput() !== undefined &&
      !isConverting();

    const handleFileChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const file = event.currentTarget.files?.[0];
      if (file !== undefined) {
        actor.send({ file, type: "file.selected" });
      }
    };

    const handleOutputChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLSelectElement)) return;
      const idx = Number.parseInt(event.currentTarget.value, 10);
      const output = SUPPORTED_OUTPUTS[idx];
      if (output !== undefined) {
        actor.send({ output, type: "output.selected" });
      }
    };

    const handleQualityInput = (event: InputEvent) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const quality = Number.parseInt(event.currentTarget.value, 10);
      if (Number.isFinite(quality)) {
        actor.send({ quality, type: "quality.selected" });
      }
    };

    const handleTrimStartInput = (event: InputEvent) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const start = Number.parseFloat(event.currentTarget.value);
      if (Number.isFinite(start)) {
        actor.send({ end: state().trimEnd, start, type: "trim.selected" });
      }
    };

    const handleTrimEndInput = (event: InputEvent) => {
      if (!(event.currentTarget instanceof HTMLInputElement)) return;
      const end = Number.parseFloat(event.currentTarget.value);
      if (Number.isFinite(end)) {
        actor.send({ end, start: state().trimStart, type: "trim.selected" });
      }
    };

    const handleCopyModeChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLSelectElement)) return;
      const val = event.currentTarget.value;
      if (Schema.is(CopyModeSchema)(val)) {
        const mode: CopyMode = val;
        actor.send({ mode, type: "copy.mode.selected" });
      }
    };

    const handleBoundaryChange = (event: Event) => {
      if (!(event.currentTarget instanceof HTMLSelectElement)) return;
      const val = event.currentTarget.value;
      if (Schema.is(BoundaryPolicySchema)(val)) {
        const boundaryPolicy: BoundaryPolicy = val;
        actor.send({ boundaryPolicy, type: "copy.boundary.selected" });
      }
    };

    return (
      <section class={containerClass}>
        <header class={headerClass}>
          <h1 class={titleClass}>Convert Video</h1>
          <p class={subtitleClass}>
            Remux, trim, or transcode clips locally in your browser using
            WebCodecs. Files never leave your device.
          </p>
        </header>

        <div class={panelClass}>
          <Field
            helper="Select a video file (MP4, WebM, MKV, MOV, AVI)."
            htmlFor="convert-file"
            label="Source video"
          >
            <input
              accept="video/*,.mkv,.mp4,.webm,.mov,.avi"
              class={fileInputClass}
              disabled={isConverting}
              id="convert-file"
              onChange={handleFileChange}
              type="file"
            />
          </Field>

          <Show when={() => state().fileName !== null}>
            <div class={metaBadgesClass}>
              <Badge tone="accent">{() => state().fileName ?? ""}</Badge>
              <Show when={() => state().fileSize !== null}>
                <Badge tone="neutral">
                  {() => formatBytes(state().fileSize ?? 0)}
                </Badge>
              </Show>
              <Show when={() => state().inputVideoCodec !== null}>
                <Badge tone="neutral">
                  {() => `Video: ${state().inputVideoCodec ?? ""}`}
                </Badge>
              </Show>
              <Show when={() => state().inputAudioCodec !== null}>
                <Badge tone="neutral">
                  {() => `Audio: ${state().inputAudioCodec ?? ""}`}
                </Badge>
              </Show>
              <Show when={() => state().duration !== null}>
                <Badge tone="neutral">
                  {() => `${(state().duration ?? 0).toFixed(2)}s`}
                </Badge>
              </Show>
            </div>
          </Show>

          <Show when={() => state().fileName !== null}>
            <Field htmlFor="convert-output" label="Output format">
              <Select
                disabled={isConverting}
                id="convert-output"
                onChange={handleOutputChange}
                value={() => String(state().outputIndex)}
              >
                <option value="-1">Choose output format...</option>
                {SUPPORTED_OUTPUTS.map((format, index) => (
                  <option
                    disabled={() =>
                      !isPassthroughCompatible(format, state().inputVideoCodec)
                    }
                    value={String(index)}
                  >
                    {format.label}
                  </option>
                ))}
              </Select>
            </Field>
          </Show>

          <Show when={isTranscode}>
            <Field
              helper="Lower CRF values produce higher quality and larger files."
              htmlFor="convert-quality"
              label="Video quality (CRF)"
            >
              <input
                class={nativeInputClass}
                disabled={isConverting}
                id="convert-quality"
                max={() =>
                  getVideoQualityRange(selectedOutput()?.videoCodec ?? "avc")
                    .max
                }
                min={() =>
                  getVideoQualityRange(selectedOutput()?.videoCodec ?? "avc")
                    .min
                }
                onInput={handleQualityInput}
                step={1}
                type="range"
                value={() => state().videoQuality}
              />
              <span class={helperTextClass}>
                {() => `CRF ${state().videoQuality}`}
              </span>
            </Field>
          </Show>

          <Show when={() => state().duration !== null}>
            <div class={twoColGridClass}>
              <Field htmlFor="convert-trim-start" label="Trim start (seconds)">
                <input
                  class={nativeInputClass}
                  disabled={isConverting}
                  id="convert-trim-start"
                  max={() => state().duration ?? 0}
                  min={0}
                  onInput={handleTrimStartInput}
                  step="0.1"
                  type="number"
                  value={() => state().trimStart}
                />
              </Field>
              <Field htmlFor="convert-trim-end" label="Trim end (seconds)">
                <input
                  class={nativeInputClass}
                  disabled={isConverting}
                  id="convert-trim-end"
                  max={() => state().duration ?? 0}
                  min={0}
                  onInput={handleTrimEndInput}
                  step="0.1"
                  type="number"
                  value={() => state().trimEnd}
                />
              </Field>
            </div>
          </Show>

          <Show when={() => selectedOutput() !== undefined && !isTranscode()}>
            <div class={twoColGridClass}>
              <Field htmlFor="convert-copy-mode" label="Passthrough copy mode">
                <Select
                  disabled={isConverting}
                  id="convert-copy-mode"
                  onChange={handleCopyModeChange}
                  value={() => state().copyMode}
                >
                  <option value="preferred">Preferred</option>
                  <option value="forced">Forced</option>
                </Select>
              </Field>
              <Field htmlFor="convert-boundary" label="Trim boundary policy">
                <Select
                  disabled={isConverting}
                  id="convert-boundary"
                  onChange={handleBoundaryChange}
                  value={() => state().boundaryPolicy}
                >
                  <option value="expand">Expand</option>
                  <option value="shrink">Shrink</option>
                </Select>
              </Field>
            </div>
          </Show>

          <Show when={isConverting}>
            <div class={headerClass}>
              <div
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={() => Math.round(state().progress)}
                class={progressTrackClass}
                role="progressbar"
              >
                <div
                  class={progressFillClass}
                  style={() => ({
                    width: `${Math.min(100, Math.max(0, state().progress))}%`,
                  })}
                />
              </div>
              <span class={helperTextClass}>
                {() => `Converting... ${Math.round(state().progress)}%`}
              </span>
            </div>
          </Show>

          <Show when={() => state().error !== null}>
            <Alert status="error" title="Conversion failed">
              {() => state().error ?? ""}
            </Alert>
          </Show>

          <Show
            when={() =>
              state().status === "success" && state().downloadUrl !== null
            }
          >
            <Alert status="success" title="Conversion complete">
              Your converted video is ready to download.
            </Alert>
          </Show>

          <div class={actionsRowClass}>
            <Button
              disabled={() => !canConvert()}
              onClick={() => actor.send({ type: "convert" })}
              size="md"
              variant="solid"
            >
              {() => (isConverting() ? "Converting..." : "Convert")}
            </Button>

            <Show
              when={() =>
                state().status === "success" && state().downloadUrl !== null
              }
            >
              <a
                class={downloadLinkClass}
                download={() => state().convertedName}
                href={() => state().downloadUrl ?? "#"}
              >
                Download {() => state().convertedName}
              </a>
            </Show>

            <Show when={() => state().fileName !== null}>
              <Button
                disabled={isConverting}
                onClick={() => actor.send({ type: "reset" })}
                size="md"
                variant="outline"
              >
                Reset
              </Button>
            </Show>
          </div>
        </div>
      </section>
    );
  });
