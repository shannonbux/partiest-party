"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Button } from "@/components/ui/Button";

type ContactStatsRow = {
  contact_id: string;
  first_name: string;
  last_name: string;
  phone_e164: string;
  note: string;
  yes_count: number;
  no_count: number;
  maybe_count: number;
  next_time_count: number;
  not_responded_count: number;
  created_at: string;
};

export function ContactsLayout({
  rows,
}: {
  rows: ContactStatsRow[];
}) {
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tableRows = useMemo(() => {
    return rows;
  }, [rows]);

  async function onCreate(formData: FormData) {
    setSaving(true);
    setError(null);
    const payload = {
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      note: String(formData.get("note") ?? ""),
    };

    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to create contact");
      setSaving(false);
      return;
    }
    setSaving(false);
    setIsNewOpen(false);
    // refresh to show the new contact
    window.location.reload();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Contacts</h1>
        <button
          type="button"
          onClick={() => setIsNewOpen(true)}
          className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          + Add new contact
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white">
        <div className="grid grid-cols-[2fr_2fr_1fr] gap-4 border-b border-zinc-100 px-5 py-3 text-xs font-medium text-zinc-700">
          <div>Name</div>
          <div className="grid grid-cols-4 gap-2">
            <div className="text-center">yes</div>
            <div className="text-center">no</div>
            <div className="text-center">regrets</div>
            <div className="text-center">no response</div>
          </div>
          <div className="text-right">Date added</div>
        </div>

        {tableRows.length === 0 ? (
          <div className="px-5 py-6 text-sm text-zinc-700">
            No contacts yet. Add one to get started.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {tableRows.map((r) => (
              <li key={r.contact_id} className="grid grid-cols-[2fr_2fr_1fr] gap-4 px-5 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {r.first_name} {r.last_name}
                  </div>
                  <div className="truncate text-xs text-zinc-600">
                    {r.phone_e164}
                    {r.note ? ` • ${r.note}` : ""}
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 text-sm text-zinc-900">
                  <div className="text-center">{r.yes_count}</div>
                  <div className="text-center">{r.no_count}</div>
                  <div className="text-center">{r.next_time_count}</div>
                  <div className="text-center">{r.not_responded_count}</div>
                </div>
                <div className="flex items-center justify-end">
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-xs text-zinc-600">
                      {new Date(r.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                    <Link
                      href={`/contacts/${r.contact_id}`}
                      className="text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        title="New Contact"
        isOpen={isNewOpen}
        onClose={() => {
          setIsNewOpen(false);
          setError(null);
        }}
      >
        <form action={onCreate} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" name="firstName" required autoFocus />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" name="lastName" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              name="phone"
              inputMode="tel"
              placeholder="+1 415 555 0123"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note">Notes</Label>
            <Textarea id="note" name="note" placeholder="Notes about them…" />
          </div>
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          <div className="flex items-center justify-end gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

