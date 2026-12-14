/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { watch } from "sigil/signal";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { CloseButton, IconButton } from "src/ui/button";
import {
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconMaximize,
  IconZoomIn,
  IconZoomOut,
} from "src/ui/icons";

const galleryWrapClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const stageWrapClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-950",
  display: "flex",
  justifyContent: "center",
  minHeight: "20rem",
  overflow: "hidden",
  position: "relative",
  width: "full",
});

const stageButtonClass = css.class({
  backgroundColor: "transparent",
  borderWidth: 0,
  cursor: "zoom-in",
  display: "flex",
  justifyContent: "center",
  padding: 0,
  width: "full",
});

const stageImgClass = css.class({
  maxHeight: "75vh",
  maxWidth: "full",
  objectFit: "contain",
});

const stageArrowLeftClass = css.class({
  left: 3,
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  zIndex: "10",
});

const stageArrowRightClass = css.class({
  position: "absolute",
  right: 3,
  top: "50%",
  transform: "translateY(-50%)",
  zIndex: "10",
});

const captionClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  paddingInline: 3,
  textAlign: "center",
  _dark: {
    color: "$tone-400",
  },
});

const thumbStripClass = css.class({
  display: "flex",
  gap: 2,
  overflowX: "auto",
  paddingBottom: 2,
  paddingInline: 3,
});

const thumbButtonClass = css.class({
  backgroundColor: "$tone-950",
  borderColor: "transparent",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "2px",
  cursor: "pointer",
  flexShrink: 0,
  height: 16,
  overflow: "hidden",
  padding: 0,
  width: 24,
});

const thumbActiveClass = css.class({
  borderColor: "$accent-500",
});

const thumbImgClass = css.class({
  height: "full",
  objectFit: "cover",
  width: "full",
});

const lightboxDialogClass = css.class({
  backgroundColor: "$tone-950",
  borderColor: "$tone-800",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$white",
  margin: "auto",
  maxHeight: "94dvh",
  maxWidth: "94vw",
  overflow: "hidden",
  padding: 0,
  width: "94vw",
});

const lightboxHeaderClass = css.class({
  alignItems: "center",
  borderBottomColor: "$tone-800",
  borderBottomStyle: "solid",
  borderBottomWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
  justifyContent: "space-between",
  paddingBlock: 2.5,
  paddingInline: 4,
});

const lightboxToolsClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 1.5,
});

const lightboxStageClass = css.class({
  alignItems: "center",
  display: "flex",
  height: "80dvh",
  justifyContent: "center",
  overflow: "auto",
  padding: 4,
  position: "relative",
});

const lightboxImgClass = css.class({
  maxHeight: "100%",
  maxWidth: "100%",
  objectFit: "contain",
  transitionDuration: "150ms",
  transitionProperty: "transform",
});

const downloadLinkClass = css.class({
  alignItems: "center",
  borderRadius: "md",
  color: "$tone-200",
  display: "inline-flex",
  height: 8,
  justifyContent: "center",
  textDecoration: "none",
  width: 8,
  _hover: {
    backgroundColor: "$tone-800",
    color: "$white",
  },
});

const GalleryStateSchema = Schema.Struct({
  activeIndex: Schema.Int,
  lightboxOpen: Schema.Boolean,
  zoom: Schema.Number,
});

export const usePostImageGallery = (props: {
  readonly images: () => ReadonlyArray<string>;
  readonly title: () => string;
}) =>
  Effect.gen(function* () {
    const state = yield* useMachine(
      valueMachine({
        events: {
          CloseLightbox: {},
          OpenLightbox: {},
          SetIndex: { index: Schema.Int },
          SetZoom: { zoom: Schema.Number },
        },
        initial: { activeIndex: 0, lightboxOpen: false, zoom: 1 },
        name: "post-image-gallery",
        on: {
          CloseLightbox: (s) => ({ ...s, lightboxOpen: false, zoom: 1 }),
          OpenLightbox: (s) => ({ ...s, lightboxOpen: true, zoom: 1 }),
          SetIndex: (s, { index }) => ({ ...s, activeIndex: index, zoom: 1 }),
          SetZoom: (s, { zoom }) => ({
            ...s,
            zoom: Math.max(1, Math.min(5, zoom)),
          }),
        },
        schema: GalleryStateSchema,
      }),
    );

    let dialogEl: HTMLDialogElement | null = null;

    const step = (delta: -1 | 1) => {
      const list = props.images();
      if (list.length <= 1) {
        return;
      }
      const next =
        (state.value().activeIndex + delta + list.length) % list.length;
      state.send.SetIndex({ index: next });
    };

    if (globalThis.window !== undefined) {
      const onKeyDown = (event: KeyboardEvent) => {
        if (!state.value().lightboxOpen) {
          return;
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        } else if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          state.send.SetZoom({ zoom: state.value().zoom + 0.5 });
        } else if (event.key === "-") {
          event.preventDefault();
          state.send.SetZoom({ zoom: state.value().zoom - 0.5 });
        }
      };
      globalThis.window.addEventListener("keydown", onKeyDown);
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          globalThis.window.removeEventListener("keydown", onKeyDown);
        }),
      );
    }

    const bindDialog = (el: HTMLElement) => {
      if (
        globalThis.HTMLDialogElement === undefined ||
        !(el instanceof HTMLDialogElement)
      ) {
        return;
      }
      dialogEl = el;
      watch(() => {
        const isOpen = state.value().lightboxOpen;
        if (isOpen && !el.open) {
          el.showModal();
        } else if (!isOpen && el.open) {
          el.close();
        }
      });
    };

    const currentKey = () => {
      const list = props.images();
      const idx = state.value().activeIndex;
      return list[idx] ?? list[0] ?? "";
    };

    return (
      <div class={galleryWrapClass}>
        <div class={stageWrapClass}>
          {Show({
            children: () => (
              <div class={stageArrowLeftClass}>
                <IconButton
                  aria-label="Previous image"
                  onClick={() => step(-1)}
                  rounded="full"
                  size="md"
                  variant="subtle"
                >
                  <IconChevronLeft size={18} />
                </IconButton>
              </div>
            ),
            when: () => props.images().length > 1,
          })}

          <button
            aria-label="Open image lightbox"
            class={stageButtonClass}
            onClick={() => state.send.OpenLightbox()}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                step(-1);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                step(1);
              }
            }}
            type="button"
          >
            <img
              alt={props.title}
              class={stageImgClass}
              loading="eager"
              src={() => assetUrl(currentKey())}
            />
          </button>

          {Show({
            children: () => (
              <div class={stageArrowRightClass}>
                <IconButton
                  aria-label="Next image"
                  onClick={() => step(1)}
                  rounded="full"
                  size="md"
                  variant="subtle"
                >
                  <IconChevronRight size={18} />
                </IconButton>
              </div>
            ),
            when: () => props.images().length > 1,
          })}
        </div>

        {Show({
          children: () => (
            <>
              <p class={captionClass}>
                {() =>
                  `Image ${state.value().activeIndex + 1} of ${props.images().length} · Use ←/→ to navigate`
                }
              </p>
              <div class={thumbStripClass}>
                {For({
                  children: (imageKey, index) => (
                    <button
                      aria-current={() =>
                        state.value().activeIndex === index()
                          ? "true"
                          : undefined
                      }
                      aria-label={`Select image ${index() + 1}`}
                      class={[
                        thumbButtonClass,
                        () =>
                          state.value().activeIndex === index() &&
                          thumbActiveClass,
                      ]}
                      onClick={() => state.send.SetIndex({ index: index() })}
                      type="button"
                    >
                      <img
                        alt={`${props.title()} thumbnail ${index() + 1}`}
                        class={thumbImgClass}
                        loading="lazy"
                        src={assetUrl(imageKey)}
                      />
                    </button>
                  ),
                  each: props.images,
                  key: (imageKey) => imageKey,
                })}
              </div>
            </>
          ),
          when: () => props.images().length > 1,
        })}

        <dialog
          aria-label="Image lightbox"
          class={lightboxDialogClass}
          onCancel={(event) => {
            event.preventDefault();
            state.send.CloseLightbox();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              state.send.CloseLightbox();
            }
          }}
          ref={bindDialog}
        >
          <div class={lightboxHeaderClass}>
            <span>
              {() =>
                `Image ${state.value().activeIndex + 1} of ${props.images().length} · ${Math.round(state.value().zoom * 100)}%`
              }
            </span>
            <div class={lightboxToolsClass}>
              <IconButton
                aria-label="Zoom out"
                onClick={() =>
                  state.send.SetZoom({ zoom: state.value().zoom - 0.5 })
                }
                size="sm"
                variant="ghost"
              >
                <IconZoomOut size={16} />
              </IconButton>
              <IconButton
                aria-label="Zoom in"
                onClick={() =>
                  state.send.SetZoom({ zoom: state.value().zoom + 0.5 })
                }
                size="sm"
                variant="ghost"
              >
                <IconZoomIn size={16} />
              </IconButton>
              <IconButton
                aria-label="Toggle fullscreen"
                onClick={() => {
                  if (dialogEl !== null && globalThis.document !== undefined) {
                    if (globalThis.document.fullscreenElement !== null) {
                      void globalThis.document.exitFullscreen();
                    } else {
                      void dialogEl.requestFullscreen();
                    }
                  }
                }}
                size="sm"
                variant="ghost"
              >
                <IconMaximize size={16} />
              </IconButton>
              <a
                aria-label="Download image"
                class={downloadLinkClass}
                download
                href={() => assetUrl(currentKey())}
                rel="noopener noreferrer"
                target="_blank"
              >
                <IconDownload size={16} />
              </a>
              <CloseButton
                aria-label="Close lightbox"
                onClick={() => state.send.CloseLightbox()}
                size="sm"
              />
            </div>
          </div>

          <div
            class={lightboxStageClass}
            onWheel={(event) => {
              event.preventDefault();
              const delta = event.deltaY < 0 ? 0.25 : -0.25;
              state.send.SetZoom({ zoom: state.value().zoom + delta });
            }}
          >
            {Show({
              children: () => (
                <div class={stageArrowLeftClass}>
                  <IconButton
                    aria-label="Previous image"
                    onClick={() => step(-1)}
                    rounded="full"
                    size="md"
                    variant="subtle"
                  >
                    <IconChevronLeft size={18} />
                  </IconButton>
                </div>
              ),
              when: () => props.images().length > 1,
            })}

            <img
              alt={props.title}
              class={lightboxImgClass}
              src={() => assetUrl(currentKey())}
              style={() => ({ transform: `scale(${state.value().zoom})` })}
            />

            {Show({
              children: () => (
                <div class={stageArrowRightClass}>
                  <IconButton
                    aria-label="Next image"
                    onClick={() => step(1)}
                    rounded="full"
                    size="md"
                    variant="subtle"
                  >
                    <IconChevronRight size={18} />
                  </IconButton>
                </div>
              ),
              when: () => props.images().length > 1,
            })}
          </div>
        </dialog>
      </div>
    );
  });
