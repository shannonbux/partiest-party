"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Button } from "@/components/ui/Button";
import { EventCover, paletteForId } from "@/components/ui/EventCover";

type EventRow = {
  id: string;
  title: string;
  starts_at: string;
  details: string;
};

type RsvpCounts = {
  yes: number;
  no: number;
  regrets: number;
  notResponded: number;
};

function formatCoverDate(iso: string) {
  const d = new Date(iso);
  const day = d
    .toLocaleDateString(undefined, { weekday: "short" })
    .toUpperCase();
  const month = d
    .toLocaleDateString(undefined, { month: "short" })
    .toUpperCase();
  const date = d.getDate();
  const hour = d.toLocaleTimeString([], { hour: "numeric" });
  return `${day} · ${month} ${date} · ${hour}`;
}

export function EventsLayout({
  events,
  rsvpCountsByEventId,
}: {
  events: EventRow[];
  rsvpCountsByEventId: Record<string, RsvpCounts>;
}) {
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [now] = useState(() => Date.now());
  const { upcoming, past } = useMemo(() => {
    const upcoming: EventRow[] = [];
    const past: EventRow[] = [];
    for (const e of events) {
      const ts = new Date(e.starts_at).getTime();
      if (ts >= now) upcoming.push(e);
      else past.push(e);
    }
    upcoming.sort(
      (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
    );
    past.sort(
      (a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
    );
    return { upcoming, past };
  }, [events, now]);

  async function onCreateEvent(formData: FormData) {
    setSaving(true);
    setError(null);

    const title = String(formData.get("title") ?? "");
    const startsAtLocal = String(formData.get("startsAt") ?? "");
    const details = String(formData.get("details") ?? "");

    const startsAt = new Date(startsAtLocal).toISOString();
    const createRes = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, startsAt, details }),
    });

    if (!createRes.ok) {
      const json = (await createRes.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(json?.error ?? "Failed to create event");
      setSaving(false);
      return;
    }

    const { id: eventId } = (await createRes.json()) as { id: string };

    setSaving(false);
    setIsNewOpen(false);
    window.location.href = `/events/${eventId}`;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="p-h1">Your events</h1>
          <p className="p-body-sm mt-1">
            {upcoming.length === 0
              ? "Nothing on the calendar. Yet."
              : upcoming.length === 1
                ? "One thing coming up."
                : `${upcoming.length} things coming up.`}
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-4">
        {upcoming.map((e) => {
          const counts = rsvpCountsByEventId[e.id] ?? {
            yes: 0,
            no: 0,
            regrets: 0,
            notResponded: 0,
          };
          return (
            <Link
              key={e.id}
              href={`/events/${e.id}`}
              className="block overflow-hidden rounded-[8px] border bg-[var(--paper-soft)] transition-shadow duration-[180ms] hover:shadow-[var(--shadow-md)]"
              style={{
                borderColor: "var(--line)",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              <EventCover
                palette={paletteForId(e.id)}
                title={e.title}
                date={formatCoverDate(e.starts_at)}
                height={200}
              />
              <div className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <p className="p-meta">
                    {counts.yes} yes · {counts.no} no · {counts.notResponded} no
                    reply
                  </p>
                  <span
                    className="text-[14px] font-semibold"
                    style={{ color: "var(--success-deep)" }}
                  >
                    {counts.yes} yes
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setIsNewOpen(true)}
          className="flex flex-col items-center justify-center gap-2 rounded-[8px] border-[1.5px] border-dashed px-6 py-8 text-center transition-colors duration-[180ms] hover:bg-[var(--paper-soft)]"
          style={{ borderColor: "var(--line-strong)" }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <path
              d="M12 5v14M5 12h14"
              stroke="var(--cocoa)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <div className="p-h4">Plan something</div>
          <p className="p-body-sm max-w-[280px]">
            Backyard hang, birthday, game night — whatever.
          </p>
        </button>
      </section>

      {past.length > 0 ? (
        <section>
          <h2 className="p-h3 mb-3">Past</h2>
          <ul className="flex flex-col">
            {past.map((e, i) => {
              const counts = rsvpCountsByEventId[e.id] ?? {
                yes: 0,
                no: 0,
                regrets: 0,
                notResponded: 0,
              };
              const d = new Date(e.starts_at);
              return (
                <li
                  key={e.id}
                  className="py-3"
                  style={{
                    borderTop:
                      i === 0 ? "1px solid var(--line)" : undefined,
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        href={`/events/${e.id}`}
                        className="p-body font-semibold hover:underline"
                      >
                        {e.title}
                      </Link>
                      <p className="p-meta mt-0.5">
                        {d.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        · {counts.yes} yes · {counts.no} no
                      </p>
                    </div>
                    <Link
                      href={`/events/${e.id}`}
                      className="shrink-0 text-[14px] font-medium underline underline-offset-4"
                      style={{ color: "var(--ink)" }}
                    >
                      View
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <Modal
        title="New event"
        isOpen={isNewOpen}
        onClose={() => {
          setIsNewOpen(false);
          setError(null);
        }}
      >
        <form action={onCreateEvent} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">What are you calling it?</Label>
            <Input
              id="title"
              name="title"
              placeholder="Backyard pizza night"
              required
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="startsAt">When</Label>
            <Input id="startsAt" name="startsAt" type="datetime-local" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="details">A note for guests (optional)</Label>
            <Textarea
              id="details"
              name="details"
              placeholder="Bring something to drink. Kids welcome."
            />
          </div>

          {error ? (
            <div
              className="rounded-[8px] border px-3 py-2 text-sm"
              style={{
                borderColor: "var(--danger)",
                background: "var(--rust-tint)",
                color: "var(--danger)",
              }}
            >
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Create event →"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
