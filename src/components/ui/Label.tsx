import type { ComponentProps } from "react";

export function Label({ className = "", ...props }: ComponentProps<"label">) {
  return (
    <label
      {...props}
      className={`text-[13px] font-medium text-[var(--fg-2)] ${className}`}
    />
  );
}
