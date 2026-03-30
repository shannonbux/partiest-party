"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

type Group = { id: string; name: string };
type ContactRow = { id: string; first_name: string; last_name: string; phone_e164: string };

export default function GroupDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const groupId = useMemo(() => params.id, [params.id]);

  const [group, setGroup] = useState<Group | null>(null);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [memberIds, setMemberIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);

      const [gRes, cRes, mRes] = await Promise.all([
        fetch(`/api/groups/${groupId}`, { cache: "no-store" }),
        fetch("/api/contacts", { cache: "no-store" }),
        fetch(`/api/groups/${groupId}/members`, { cache: "no-store" }),
      ]);

      if (!gRes.ok || !cRes.ok || !mRes.ok) {
        if (!cancelled) setError("Failed to load group");
        if (!cancelled) setLoading(false);
        return;
      }

      const gJson = (await gRes.json()) as { group: Group };
      const cJson = (await cRes.json()) as { contacts: ContactRow[] };
      const mJson = (await mRes.json()) as { members: string[] };

      if (!cancelled) setGroup(gJson.group);
      if (!cancelled) setContacts(cJson.contacts);
      if (!cancelled) setMemberIds(new Set(mJson.members));
      if (!cancelled) setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  async function onSaveName(formData: FormData) {
    if (!group) return;
    setSaving(true);
    setError(null);
    const name = String(formData.get("name") ?? "");
    const res = await fetch(`/api/groups/${groupId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to save group");
      setSaving(false);
      return;
    }
    setGroup({ ...group, name });
    setSaving(false);
  }

  async function onDelete() {
    if (!confirm("Delete this group? This cannot be undone.")) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/groups/${groupId}`, { method: "DELETE" });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to delete group");
      setSaving(false);
      return;
    }
    router.push("/groups");
  }

  async function toggleMember(contactId: string, nextChecked: boolean) {
    setError(null);
    if (nextChecked) {
      const addRes = await fetch(`/api/groups/${groupId}/members`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contactId }),
      });
      if (!addRes.ok) {
        const json = (await addRes.json().catch(() => null)) as { error?: string } | null;
        setError(json?.error ?? "Failed to add member");
        return;
      }
    } else {
      const res = await fetch(`/api/groups/${groupId}/members`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contactId }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(json?.error ?? "Failed to remove member");
        return;
      }
    }

    setMemberIds((prev) => {
      const next = new Set(prev);
      if (nextChecked) next.add(contactId);
      else next.delete(contactId);
      return next;
    });
  }

  return (
    <Card
      title={loading ? "Group" : group?.name ?? "Group"}
      description="Rename the group and manage membership."
      actions={<ButtonLink href="/groups">Back</ButtonLink>}
    >
      {loading ? (
        <div className="text-sm text-zinc-700">Loading...</div>
      ) : group ? (
        <div className="flex flex-col gap-6">
          <form action={onSaveName} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Group name</Label>
              <Input id="name" name="name" defaultValue={group.name} required />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button type="button" variant="danger" onClick={onDelete} disabled={saving}>
                Delete group
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>

          <div className="rounded-2xl border border-zinc-200">
            <div className="border-b border-zinc-100 p-4 text-sm font-medium">
              Members
            </div>
            <div className="p-4">
              {contacts.length === 0 ? (
                <div className="text-sm text-zinc-700">
                  Create contacts first, then add them to a group.
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {contacts.map((c) => {
                    const checked = memberIds.has(c.id);
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-3">
                        <label className="flex min-w-0 items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => toggleMember(c.id, e.target.checked)}
                            className="h-4 w-4"
                          />
                          <span className="truncate text-sm">
                            {c.first_name} {c.last_name}
                            <span className="text-zinc-600"> • {c.phone_e164}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="text-sm text-zinc-700">Not found.</div>
      )}
    </Card>
  );
}

