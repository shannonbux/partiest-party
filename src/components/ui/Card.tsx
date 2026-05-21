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
    <section
      className="overflow-hidden rounded-[8px] border bg-[var(--paper-soft)]"
      style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-sm)" }}
    >
      <header
        className="flex flex-col gap-2 border-b p-5 sm:flex-row sm:items-start sm:justify-between"
        style={{ borderColor: "var(--line)" }}
      >
        <div>
          <div className="p-h3">{title}</div>
          {description ? (
            <p className="p-body-sm mt-1">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}
