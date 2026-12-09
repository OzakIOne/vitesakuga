import type { ReactNode } from "react";
import { css } from "src/styles/css";

const shellClass = css.class({
  marginInline: "auto",
  maxWidth: "3xl",
  paddingInline: 5,
  paddingBlock: 12,
  sm: { paddingBlock: 20 },
});

const headerClass = css.class({
  marginBottom: 12,
});

const eyebrowClass = css.class({
  marginBottom: 3,
  fontSize: "sm",
  fontWeight: "medium",
  color: "$accent-600",
  _dark: { color: "$accent-400" },
});

const titleClass = css.class({
  fontSize: "4xl",
  fontWeight: "bold",
  letterSpacing: "tight",
  sm: { fontSize: "5xl" },
});

const descriptionClass = css.class({
  marginTop: 4,
  fontSize: "lg",
  color: "$tone-600",
  _dark: { color: "$tone-400" },
});

type EditorialShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function EditorialShell({
  children,
  description,
  eyebrow,
  title,
}: EditorialShellProps) {
  return (
    <div className={shellClass}>
      <header className={headerClass}>
        <p className={eyebrowClass}>{eyebrow}</p>
        <h1 className={titleClass}>{title}</h1>
        <p className={descriptionClass}>{description}</p>
      </header>
      {children}
    </div>
  );
}
