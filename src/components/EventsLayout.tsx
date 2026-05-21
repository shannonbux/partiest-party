"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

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
    upcoming.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    past.sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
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
      const json = (await createRes.json().catch(() => null)) as { error?: string } | null;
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
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Events</h1>
        <button
          type="button"
          onClick={() => setIsNewOpen(true)}
          className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          aria-label="New event"
        >
          +
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="text-sm font-medium">Events</div>

        <div className="mt-4">
          <div className="text-sm font-semibold text-zinc-900">upcoming</div>
          {upcoming.length === 0 ? (
            <div className="mt-2 text-sm text-zinc-700">No upcoming events.</div>
          ) : (
            <ul className="mt-2 flex flex-col gap-3">
              {upcoming.map((e) => {
                const counts = rsvpCountsByEventId[e.id] ?? {
                  yes: 0,
                  no: 0,
                  regrets: 0,
                  notResponded: 0,
                };
                const d = new Date(e.starts_at);
                return (
                  <li key={e.id} className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-zinc-900">
                        {e.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-700">
                        <span>
                          {d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}{" "}
                          {d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                        </span>
                        <span>{counts.yes} “yes”</span>
                        <span>{counts.no} “no”</span>
                        <span>{counts.notResponded} “not responded”</span>
                      </div>
                    </div>
                    <Link
                      href={`/events/${e.id}`}
                      className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                    >
                      View
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mt-8">
          <div className="text-sm font-semibold text-zinc-900">Past</div>
          {past.length === 0 ? (
            <div className="mt-2 text-sm text-zinc-700">No past events.</div>
          ) : (
            <ul className="mt-2 flex flex-col gap-3">
              {past.map((e) => {
                const counts = rsvpCountsByEventId[e.id] ?? {
                  yes: 0,
                  no: 0,
                  regrets: 0,
                  notResponded: 0,
                };
                const d = new Date(e.starts_at);
                return (
                  <li key={e.id} className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-zinc-900">
                        {e.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-700">
                        <span>
                          {d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}{" "}
                          {d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                        </span>
                        <span>{counts.yes} “yes”</span>
                        <span>{counts.no} “no”</span>
                        <span>{counts.notResponded} “not responded”</span>
                      </div>
                    </div>
                    <Link
                      href={`/events/${e.id}`}
                      className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                    >
                      View
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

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
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required autoFocus />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startsAt">Date & time</Label>
              <Input id="startsAt" name="startsAt" type="datetime-local" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="timeNote">Time</Label>
              <Input id="timeNote" value="(included in Date field)" readOnly />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="details">Details</Label>
            <Textarea id="details" name="details" />
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

