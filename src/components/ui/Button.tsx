import Link from "next/link";
import type { ComponentProps } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "yes";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[8px] px-5 py-3 text-[15px] font-semibold transition-colors duration-[180ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--cocoa)] text-[var(--paper)] hover:bg-[var(--cocoa-deep)]",
  secondary:
    "bg-[var(--paper)] text-[var(--ink)] border border-[var(--line-strong)] hover:bg-[var(--paper-deep)]",
  danger:
    "bg-[var(--rust)] text-[var(--paper)] hover:bg-[var(--rust-deep)]",
  ghost:
    "bg-transparent text-[var(--ink)] hover:bg-[var(--cocoa-tint)]",
  yes: "bg-[var(--success)] text-[var(--paper)] hover:bg-[var(--success-deep)]",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button {...props} className={`${base} ${variants[variant]} ${className}`} />
  );
}

export function ButtonLink({
  variant = "secondary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link {...props} className={`${base} ${variants[variant]} ${className}`} />
  );
}
