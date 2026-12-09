import { Skeleton } from "src/components/ui/feedback";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";

const cardGridClass = css.class({
  display: "grid",
  gridTemplateColumns: "repeat(1, minmax(0, 1fr))",
  gap: 4,
  sm: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
  md: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
  lg: { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" },
});

const cardStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const thumbSkeletonClass = css.class({
  aspectRatio: "16 / 9",
  width: "full",
});

const titleSkeletonClass = css.class({
  height: 5,
  width: "75%",
});

const subtitleSkeletonClass = css.class({
  height: 4,
  width: "50%",
});

const listStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const listCardClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  padding: 4,
  _dark: { borderColor: "$tone-700" },
});

const listTitleSkeletonClass = css.class({
  height: 5,
  width: "66.666667%",
});

const listSubtitleSkeletonClass = css.class({
  height: 4,
  width: "33.333333%",
});

export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <output
      aria-label="Loading cards"
      aria-live="polite"
      className={cardGridClass}
    >
      {Array.from({ length: count }, (_, index) => (
        <div className={cardStackClass} key={index}>
          <Skeleton className={thumbSkeletonClass} />
          <Skeleton className={titleSkeletonClass} />
          <Skeleton className={subtitleSkeletonClass} />
        </div>
      ))}
    </output>
  );
}

export function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <output aria-label="Loading list" aria-live="polite">
      <span className={srOnlyClass}>Loading list…</span>
      <div className={listStackClass}>
        {Array.from({ length: count }, (_, index) => (
          <div className={listCardClass} key={index}>
            <Skeleton className={listTitleSkeletonClass} />
            <Skeleton className={listSubtitleSkeletonClass} />
          </div>
        ))}
      </div>
    </output>
  );
}

export function AdminSkeleton() {
  return <ListSkeleton count={3} />;
}
