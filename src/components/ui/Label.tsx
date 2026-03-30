import type { ComponentProps } from "react";

export function Label({ className = "", ...props }: ComponentProps<"label">) {
  return (
    <label
      {...props}
      className={`text-sm font-medium text-zinc-900 ${className}`}
    />
  );
}

