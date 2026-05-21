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

const AVATAR_PALETTE = [
  "#C08460",
  "#1F5D5D",
  "#6B4A2B",
  "#B85138",
  "#7A7A3A",
  "#C79437",
  "#D9C39A",
];

function avatarBg(name: string) {
  if (!name) return AVATAR_PALETTE[0];
  return AVATAR_PALETTE[name.charCodeAt(0) % AVATAR_PALETTE.length];
}

function initialsFor(first: string, last: string) {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "·";
}

export function ContactsLayout({ rows }: { rows: ContactStatsRow[] }) {
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tableRows = useMemo(() => rows, [rows]);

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
      const json = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(json?.error ?? "Failed to create contact");
      setSaving(false);
      return;
    }
    setSaving(false);
    setIsNewOpen(false);
    window.location.reload();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="p-h1">Contacts</h1>
          <p className="p-body-sm mt-1">
            {tableRows.length === 0
              ? "Add a few people to get started."
              : `${tableRows.length} ${tableRows.length === 1 ? "person" : "people"}.`}
          </p>
        </div>
        <Button type="button" onClick={() => setIsNewOpen(true)}>
          + Add someone
        </Button>
      </div>

      <div
        className="overflow-hidden rounded-[8px] border bg-[var(--paper-soft)]"
        style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-sm)" }}
      >
        {tableRows.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="p-body-sm">No contacts yet.</p>
          </div>
        ) : (
          <ul>
            {tableRows.map((r, i) => {
              const fullName = `${r.first_name} ${r.last_name}`.trim();
              return (
                <li
                  key={r.contact_id}
                  className="flex items-center gap-4 px-5 py-4"
                  style={{
                    borderTop: i === 0 ? undefined : "1px solid var(--line)",
                  }}
                >
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold"
                    style={{
                      background: avatarBg(r.first_name),
                      color: "var(--paper)",
                    }}
                    aria-hidden
                  >
                    {initialsFor(r.first_name, r.last_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="p-body truncate font-semibold">
                      {fullName}
                    </div>
                    <div className="p-meta truncate">
                      {r.phone_e164}
                      {r.note ? ` · ${r.note}` : ""}
                    </div>
                  </div>
                  <div className="hidden flex-col items-end gap-0.5 sm:flex">
                    <div
                      className="text-[14px] font-semibold"
                      style={{ color: "var(--success-deep)" }}
                    >
                      {r.yes_count} yes
                    </div>
                    <div className="p-meta">
                      {r.no_count} no · {r.not_responded_count} no reply
                    </div>
                  </div>
                  <Link
                    href={`/contacts/${r.contact_id}`}
                    className="text-[14px] font-medium underline underline-offset-4"
                    style={{ color: "var(--ink)" }}
                  >
                    View
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal
        title="New contact"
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
            <Textarea id="note" name="note" placeholder="Anything to remember…" />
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
              {saving ? "Saving…" : "Save contact"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
