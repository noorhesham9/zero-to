import type { ButtonHTMLAttributes, ElementType, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

// Small presentational primitives (Phase 02.2). Styling lives in styles/components.css.

/** Underlined editorial text link with an optional trailing glyph. */
export function EditorialLink({ children, glyph = "↗", className, ...props }: LinkProps & { glyph?: string | null }) {
  return (
    <Link className={["text-link", className].filter(Boolean).join(" ")} {...props}>
      <span>{children}</span>
      {glyph && <span aria-hidden="true">{glyph}</span>}
    </Link>
  );
}

/** Square icon button. The accessible name is mandatory because the icon is hidden from assistive technology. */
export function IconButton({ label, icon, className, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: ReactNode }) {
  return (
    <button type={type} aria-label={label} className={["icon-button", className].filter(Boolean).join(" ")} {...props}>
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}

/** Horizontal page container with responsive gutters. */
export function Container({ as: Tag = "div", className, children }: { as?: ElementType; className?: string; children: ReactNode }) {
  return <Tag className={["shell", className].filter(Boolean).join(" ")}>{children}</Tag>;
}

/** Eyebrow + heading pair. `level` keeps the document outline explicit at each call site. */
export function SectionHeading({ id, level, eyebrow, children, className }: {
  id?: string;
  level: 1 | 2 | 3;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}) {
  const Heading = `h${level}` as const;
  return (
    <div className={["section-heading", className].filter(Boolean).join(" ")}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Heading id={id} tabIndex={level === 1 ? -1 : undefined}>{children}</Heading>
    </div>
  );
}

export type StatusTone = "idle" | "pending" | "success" | "error";

/** Polite live region for form and operation status. Empty when there is nothing to say. */
export function StatusMessage({ tone, children }: { tone: StatusTone; children?: ReactNode }) {
  return (
    <p role="status" className="status" data-status={tone}>
      {children}
    </p>
  );
}
