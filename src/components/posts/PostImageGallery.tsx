import { useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { Button } from "src/components/ui/button";
import { Box, HStack } from "src/components/ui/layout";
import { Image } from "src/components/ui/media";
import { assetUrl } from "src/lib/assets/url";
import { css } from "src/styles/css";
import { cx } from "src/styles/cx";
import Lightbox from "yet-another-react-lightbox";
import Download from "yet-another-react-lightbox/plugins/download";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Zoom from "yet-another-react-lightbox/plugins/zoom";

import "yet-another-react-lightbox/styles.css";

const galleryFrameClass = css.class({
  position: "relative",
  overflow: "hidden",
  borderRadius: "md",
});

const openLightboxButtonClass = css.class({
  display: "block",
  width: "full",
  cursor: "zoom-in",
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-600",
  },
});

const mainImageClass = css.class({
  display: "block",
  maxHeight: "min(75vh, 900px)",
  width: "full",
  objectFit: "contain",
});

const navButtonBaseClass = css.class({
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  opacity: 0,
  _groupFocusWithin: {
    opacity: 1,
  },
  _groupHover: {
    opacity: 1,
  },
});

const prevButtonPositionClass = css.class({
  left: 3,
});

const nextButtonPositionClass = css.class({
  right: 3,
});

const thumbnailButtonBaseClass = css.class({
  width: 20,
  flexShrink: 0,
  overflow: "hidden",
  borderRadius: "sm",
  borderWidth: "2px",
  borderStyle: "solid",
  padding: 0,
});

const thumbnailButtonActiveClass = css.class({
  borderColor: "$accent-500",
});

const thumbnailButtonInactiveClass = css.class({
  borderColor: "transparent",
  opacity: 0.7,
  _hover: {
    opacity: 1,
  },
});

const thumbnailImageClass = css.class({
  aspectRatio: "1 / 1",
  width: "full",
  objectFit: "cover",
});

type PostImageGalleryProps = {
  images: string[];
  title: string;
};

export function PostImageGallery({ images, title }: PostImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  if (images.length === 0) {
    return null;
  }

  const slides = images.map((key, index) => ({
    alt: title || "Post image",
    download: true,
    src: assetUrl(key),
    index,
  }));
  const activeSlide = slides[activeIndex];

  const move = (offset: number) => {
    setActiveIndex((current) => {
      const next = current + offset;
      if (next < 0) {
        return images.length - 1;
      }
      if (next >= images.length) {
        return 0;
      }
      return next;
    });
  };

  return (
    <section aria-label="Post image gallery">
      <div className={cx("group", galleryFrameClass)}>
        <button
          aria-keyshortcuts="ArrowLeft ArrowRight"
          aria-label={
            "Open image " + (activeIndex + 1) + " of " + images.length
          }
          className={openLightboxButtonClass}
          onClick={() => setIsLightboxOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              move(event.key === "ArrowLeft" ? -1 : 1);
            }
          }}
          type="button"
        >
          {activeSlide && (
            <Image
              alt={activeSlide.alt}
              className={mainImageClass}
              fetchPriority="high"
              loading="eager"
              src={activeSlide.src}
            />
          )}
        </button>
        {images.length > 1 && (
          <>
            <Button
              aria-label="Previous image"
              className={cx(navButtonBaseClass, prevButtonPositionClass)}
              onClick={(event) => {
                event.stopPropagation();
                move(-1);
              }}
              size="sm"
              variant="solid"
            >
              <LuChevronLeft />
            </Button>
            <Button
              aria-label="Next image"
              className={cx(navButtonBaseClass, nextButtonPositionClass)}
              onClick={(event) => {
                event.stopPropagation();
                move(1);
              }}
              size="sm"
              variant="solid"
            >
              <LuChevronRight />
            </Button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <nav aria-label="Post image thumbnails">
          <HStack gap={2} mt={2} overflowX="auto">
            {slides.map((slide, index) => (
              <button
                aria-current={index === activeIndex ? "true" : undefined}
                aria-label={
                  "Show image " + (index + 1) + " of " + images.length
                }
                className={cx(
                  thumbnailButtonBaseClass,
                  index === activeIndex
                    ? thumbnailButtonActiveClass
                    : thumbnailButtonInactiveClass,
                )}
                key={slide.src}
                onClick={() => setActiveIndex(index)}
                type="button"
              >
                <Image alt="" className={thumbnailImageClass} src={slide.src} />
              </button>
            ))}
          </HStack>
        </nav>
      )}

      <Box color="fg.muted" fontSize="sm" mt={2} textAlign="center">
        Image {activeIndex + 1} of {images.length} · Use ←/→ to navigate
      </Box>

      <Lightbox
        close={() => setIsLightboxOpen(false)}
        index={activeIndex}
        on={{
          view: ({ index }) => setActiveIndex(index),
        }}
        open={isLightboxOpen}
        plugins={[Download, Fullscreen, Zoom]}
        slides={slides}
        zoom={{ maxZoomPixelRatio: 5, scrollToZoom: true }}
      />
    </section>
  );
}
