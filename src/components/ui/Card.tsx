import type { ReactNode } from "react";

export function Card({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white">
      <header className="flex flex-col gap-2 border-b border-zinc-100 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-base font-semibold tracking-tight">{title}</div>
          {description ? (
            <div className="mt-1 text-sm text-zinc-700">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

