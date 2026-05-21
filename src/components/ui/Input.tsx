import type { ComponentProps } from "react";

const inputBase =
  "w-full rounded-[8px] border bg-[var(--paper-soft)] px-4 py-[14px] text-[16px] text-[var(--ink)] outline-none transition-shadow duration-[180ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] placeholder:text-[var(--fg-3)] focus:border-[var(--cocoa)] focus:shadow-[0_0_0_3px_var(--cocoa-tint)]";

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return (
    <input
      {...props}
      className={`${inputBase} ${className}`}
      style={{ borderColor: "var(--line)", ...(props.style ?? {}) }}
    />
  );
}

export function Textarea({
  className = "",
  ...props
}: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={`${inputBase} min-h-28 resize-none ${className}`}
      style={{ borderColor: "var(--line)", ...(props.style ?? {}) }}
    />
  );
}
