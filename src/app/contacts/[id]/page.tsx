"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

type Contact = {
  id: string;
  first_name: string;
  last_name: string;
  phone_e164: string;
  note: string;
};

export default function ContactDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = useMemo(() => params.id, [params.id]);

  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/contacts/${id}`, { cache: "no-store" });
      if (!res.ok) {
        if (!cancelled) setError("Failed to load contact");
        if (!cancelled) setLoading(false);
        return;
      }
      const json = (await res.json()) as { contact: Contact };
      if (!cancelled) setContact(json.contact);
      if (!cancelled) setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onSave(formData: FormData) {
    setSaving(true);
    setError(null);
    setSuccess(null);

    const payload = {
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      note: String(formData.get("note") ?? ""),
    };

    const res = await fetch(`/api/contacts/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to save contact");
      setSaving(false);
      return;
    }

    setSuccess("Saved");
    setSaving(false);
    // refresh local state
    const refreshed = await fetch(`/api/contacts/${id}`, { cache: "no-store" });
    if (refreshed.ok) {
      const json = (await refreshed.json()) as { contact: Contact };
      setContact(json.contact);
    }
  }

  async function onDelete() {
    if (!confirm("Delete this contact? This cannot be undone.")) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to delete contact");
      setDeleting(false);
      return;
    }
    router.push("/contacts");
  }

  return (
    <Card
      title={loading ? "Contact" : `${contact?.first_name ?? ""} ${contact?.last_name ?? ""}`.trim() || "Contact"}
      description="Edit details or delete."
      actions={<ButtonLink href="/contacts">Back</ButtonLink>}
    >
      {loading ? (
        <div className="text-sm text-zinc-700">Loading...</div>
      ) : contact ? (
        <form action={onSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" name="firstName" required defaultValue={contact.first_name} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" name="lastName" defaultValue={contact.last_name} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone (E.164 stored)</Label>
            <Input id="phone" name="phone" required defaultValue={contact.phone_e164} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" defaultValue={contact.note} />
          </div>
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          {success ? (
            <div className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
              {success}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="danger" onClick={onDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="text-sm text-zinc-700">Not found.</div>
      )}
    </Card>
  );
}

