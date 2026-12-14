/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { element } from "sigil/host";
import { useMachine, valueMachine } from "sigil/machine";

if ("window" in globalThis) {
  void import("media-chrome");
}
import { For, Show } from "sigil/render";
import { assetUrl } from "src/lib/assets/url";
import type { VideoMetadata } from "src/lib/posts/posts.schema";
import { getVideoMetadataRows } from "src/lib/posts/video-metadata";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { IconInfo } from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";
import { isEditableTarget } from "src/utils/keyboard-target";

const controllerClass = css.class({
  backgroundColor: "$black",
  display: "block",
  width: "full",
});

const videoElClass = css.class({
  display: "block",
  maxHeight: "75vh",
  width: "full",
});

const frameBtnClass = css.class({
  backgroundColor: "transparent",
  borderWidth: 0,
  color: "$white",
  cursor: "pointer",
  fontFamily: "mono",
  fontSize: "xs",
  paddingInline: 2,
});

const rateSelectClass = css.class({
  backgroundColor: "transparent",
  borderWidth: 0,
  color: "$white",
  cursor: "pointer",
  fontFamily: "mono",
  fontSize: "xs",
  paddingInline: 1.5,
});

const metaListClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const metaRowClass = css.class({
  alignItems: "baseline",
  borderBottomColor: "$tone-100",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  fontSize: "xs",
  gap: 3,
  justifyContent: "space-between",
  paddingBottom: 1.5,
  _dark: {
    borderBottomColor: "$tone-800",
  },
  _last: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
});

const metaLabelClass = css.class({
  color: "$tone-500",
  fontWeight: "medium",
  _dark: {
    color: "$tone-400",
  },
});

const metaValueClass = css.class({
  color: "$tone-900",
  fontVariantNumeric: "tabular-nums",
  textAlign: "right",
  _dark: {
    color: "$tone-100",
  },
});

const settingsCodeClass = css.class({
  backgroundColor: "$tone-100",
  borderRadius: "md",
  color: "$tone-800",
  fontFamily: "mono",
  fontSize: "xs",
  marginTop: 1.5,
  overflowX: "auto",
  padding: 2,
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  _dark: {
    backgroundColor: "$tone-950",
    color: "$tone-200",
  },
});

const detailsSummaryClass = css.class({
  color: "$tone-800",
  cursor: "pointer",
  fontSize: "sm",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-200",
  },
});

const ACTIVATABLE_SELECTOR = "button, a, [role='button'], [role='link']";

const MIN_VISIBLE_FRACTION = 0.5;

const isMostlyInViewport = (element: Element): boolean => {
  const rect = element.getBoundingClientRect();
  if (rect.height === 0) {
    return false;
  }
  const visibleHeight =
    Math.min(rect.bottom, globalThis.window.innerHeight) -
    Math.max(rect.top, 0);
  return visibleHeight / rect.height >= MIN_VISIBLE_FRACTION;
};

const STUDY_RATES = [0.25, 0.5, 0.75, 1] as const;

const parseFrameRate = (metadata: VideoMetadata | undefined): number | null => {
  const raw = metadata?.FrameRate;
  if (raw === undefined) {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : null;
};

export const useSakugaVideoPlayer = (props: {
  readonly thumbnailKey: () => string;
  readonly videoKey: () => string;
  readonly videoMetadata: () => VideoMetadata | undefined;
}) =>
  Effect.gen(function* () {
    let videoEl: HTMLVideoElement | null = null;

    const getStepSeconds = (): number => {
      const fps = parseFrameRate(props.videoMetadata());
      return fps !== null ? 1 / fps : 0.04;
    };

    const stepFrame = (direction: -1 | 1) => {
      if (videoEl === null) {
        return;
      }
      videoEl.pause();
      const offset = getStepSeconds() * direction;
      const duration = Number.isFinite(videoEl.duration)
        ? videoEl.duration
        : Number.MAX_SAFE_INTEGER;
      videoEl.currentTime = Math.max(
        0,
        Math.min(duration, videoEl.currentTime + offset),
      );
    };

    if (globalThis.document !== undefined) {
      const onKeyDown = (event: KeyboardEvent) => {
        if (videoEl === null) {
          return;
        }
        const target = event.target;
        if (
          isEditableTarget(target) ||
          (target instanceof Element &&
            target.closest(ACTIVATABLE_SELECTOR) !== null)
        ) {
          return;
        }
        if (event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }

        if (event.key === " " || event.code === "Space") {
          const activeElement = globalThis.document.activeElement;
          if (activeElement === videoEl) {
            return;
          }
          const player = videoEl.closest("media-controller") ?? videoEl;
          const focusInPlayer =
            activeElement !== null && player.contains(activeElement);
          const pageHasNoFocus =
            activeElement === null ||
            activeElement === globalThis.document.body;
          if (
            !focusInPlayer &&
            !(pageHasNoFocus && isMostlyInViewport(player))
          ) {
            return;
          }
          event.preventDefault();
          if (videoEl.paused) {
            void videoEl.play();
          } else {
            videoEl.pause();
          }
          return;
        }

        if (event.key === ",") {
          event.preventDefault();
          stepFrame(-1);
          return;
        }

        if (event.key === ".") {
          event.preventDefault();
          stepFrame(1);
        }
      };

      globalThis.document.addEventListener("keydown", onKeyDown);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          globalThis.document.removeEventListener("keydown", onKeyDown);
        }),
      );
    }

    const bindVideo = (el: HTMLElement) => {
      if (
        globalThis.HTMLVideoElement !== undefined &&
        el instanceof HTMLVideoElement
      ) {
        videoEl = el;
      }
    };

    return element("media-controller", {
      children: [
        <video
          class={videoElClass}
          playsinline
          poster={assetUrl(props.thumbnailKey())}
          preload="metadata"
          ref={bindVideo}
          slot="media"
          src={assetUrl(props.videoKey())}
        />,
        element("media-control-bar", {
          children: [
            element("media-play-button", {}),
            <button
              aria-label="Seek previous frame"
              class={frameBtnClass}
              onClick={() => stepFrame(-1)}
              title="Previous frame (,)"
              type="button"
            >
              &lt;1f
            </button>,
            <button
              aria-label="Seek next frame"
              class={frameBtnClass}
              onClick={() => stepFrame(1)}
              title="Next frame (.)"
              type="button"
            >
              1f&gt;
            </button>,
            element("media-mute-button", {}),
            element("media-volume-range", {}),
            element("media-time-range", {}),
            element("media-time-display", { showduration: "" }),
            <select
              aria-label="Playback speed"
              class={rateSelectClass}
              onChange={(event) => {
                if (
                  event.currentTarget instanceof HTMLSelectElement &&
                  videoEl !== null
                ) {
                  const rate = Number(event.currentTarget.value);
                  if (Number.isFinite(rate) && rate > 0) {
                    videoEl.playbackRate = rate;
                  }
                }
              }}
              title="Playback speed"
            >
              {STUDY_RATES.map((rate) => (
                <option selected={rate === 1} value={String(rate)}>
                  {rate}x
                </option>
              ))}
            </select>,
            element("media-fullscreen-button", {}),
          ],
        }),
      ],
      class: controllerClass,
    });
  });

const VideoMetadataList = (props: {
  readonly metadata: () => VideoMetadata | undefined;
}) => {
  const rows = () => getVideoMetadataRows(props.metadata());
  return (
    <dl class={metaListClass}>
      {For({
        children: (row) => (
          <div class={metaRowClass}>
            <dt class={metaLabelClass}>{row.label}</dt>
            <dd class={metaValueClass}>
              {row.settings !== undefined ? (
                <details>
                  <summary>View settings</summary>
                  <pre class={settingsCodeClass}>{row.settings}</pre>
                </details>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ),
        each: rows,
        key: (row) => row.key,
      })}
    </dl>
  );
};

export const useVideoMetadataControls = (props: {
  readonly metadata: () => VideoMetadata | undefined;
}) =>
  Effect.gen(function* () {
    const open = yield* useMachine(
      valueMachine({
        events: { Close: {}, Open: {} },
        initial: false,
        name: "video-metadata-dialog",
        on: { Close: () => false, Open: () => true },
        schema: Schema.Boolean,
      }),
    );

    const hasMetadata = () => getVideoMetadataRows(props.metadata()).length > 0;

    const button = Show({
      children: () => (
        <Button onClick={() => open.send.Open()} size="sm" variant="outline">
          <IconInfo size={15} />
          Media Info
        </Button>
      ),
      when: hasMetadata,
    });

    const collapsiblePanel = Show({
      children: () => (
        <details>
          <summary class={detailsSummaryClass}>Video Metadata</summary>
          <div class={metaListClass}>
            <VideoMetadataList metadata={props.metadata} />
          </div>
        </details>
      ),
      when: hasMetadata,
    });

    const dialog = (
      <DialogModal
        onClose={() => open.send.Close()}
        open={open.value}
        size="md"
        title="Video Metadata"
      >
        <VideoMetadataList metadata={props.metadata} />
      </DialogModal>
    );

    return {
      button,
      collapsiblePanel,
      dialog,
    };
  });
