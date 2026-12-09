import { css } from "src/styles/css";

import { CardGridSkeleton } from "./LoadingSkeletons";

const sectionClass = css.class({
  marginInline: "auto",
  width: "full",
  maxWidth: "5xl",
  paddingInline: 4,
  paddingBlock: 8,
});

export function RoutePending() {
  return (
    <section className={sectionClass}>
      <CardGridSkeleton count={6} />
    </section>
  );
}
