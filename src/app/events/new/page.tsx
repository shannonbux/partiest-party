"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function NewEventPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setSaving(true);
    setError(null);

    const startsAtLocal = String(formData.get("startsAt") ?? "");
    const startsAt = new Date(startsAtLocal).toISOString();

    const payload = {
      title: String(formData.get("title") ?? ""),
      startsAt,
      details: String(formData.get("details") ?? ""),
    };

    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to create event");
      setSaving(false);
      return;
    }

    const json = (await res.json()) as { id: string };
    router.push(`/events/${json.id}`);
  }

  return (
    <Card title="New event" description="Create an event with date/time and details.">
      <form action={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required autoFocus placeholder="e.g. Dinner at my place" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="startsAt">Date & time</Label>
          <Input id="startsAt" name="startsAt" type="datetime-local" required />
          <div className="text-xs text-zinc-600">
            Stored with timezone in the database.
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="details">Details</Label>
          <Textarea id="details" name="details" placeholder="Anything people should know..." />
        </div>
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        <div className="flex items-center justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Create event"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

