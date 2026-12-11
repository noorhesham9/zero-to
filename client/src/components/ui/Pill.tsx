import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

// Pill controls (Phase 02.2 primitives).
// primary   = filled pill with an arrow (main call to action)
// secondary = outlined pill
// No magnetic, liquid or hold behaviour: those belong to later, separately authorized phases.

export type PillVariant = "primary" | "secondary";

const className = (variant: PillVariant, extra?: string) => ["pill", `pill--${variant}`, extra].filter(Boolean).join(" ");

function Arrow() {
  return <span className="pill__arrow" aria-hidden="true">↗</span>;
}

interface PillLinkProps extends Omit<LinkProps, "className"> {
  variant?: PillVariant;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

export function PillLink({ variant = "primary", arrow = variant === "primary", className: extra, children, ...props }: PillLinkProps) {
  return (
    <Link className={className(variant, extra)} {...props}>
      <span>{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PillVariant;
  arrow?: boolean;
}

export function PillButton({ variant = "primary", arrow = variant === "primary", className: extra, children, type = "button", ...props }: PillButtonProps) {
  return (
    <button type={type} className={className(variant, extra)} {...props}>
      <span>{children}</span>
      {arrow && <Arrow />}
    </button>
  );
}
