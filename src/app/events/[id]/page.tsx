"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import type { RsvpStatus } from "@/lib/types";
import { computeInvitedContacts } from "@/lib/invites";
import { renderTemplate } from "@/lib/templates";
import { buildSmsHref } from "@/lib/sms";

type ContactRow = { id: string; first_name: string; last_name: string; phone_e164: string; note: string };
type GroupRow = { id: string; name: string };
type GroupMemberRow = { group_id: string; contact_id: string };
type EventRow = { id: string; title: string; starts_at: string; details: string; message_template: string };
type InviteRow = { id: string; source: "contact" | "group"; contact_id: string | null; group_id: string | null };
type RsvpRow = { contact_id: string; status: RsvpStatus };

const RSVP_OPTIONS: Array<{ value: RsvpStatus; label: string }> = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "maybe", label: "Maybe" },
  { value: "next_time", label: "Regrets" },
  { value: "not_responded", label: "Not responded" },
];

function toDatetimeLocalValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export default function EventDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const eventId = useMemo(() => params.id, [params.id]);

  const [event, setEvent] = useState<EventRow | null>(null);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [rsvps, setRsvps] = useState<RsvpRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteSaving, setInviteSaving] = useState(false);
  const [inviteContactIds, setInviteContactIds] = useState<Set<string>>(new Set());
  const [inviteGroupIds, setInviteGroupIds] = useState<Set<string>>(new Set());
  const [inviteMessage, setInviteMessage] = useState<string>("");
  const [inviteSearch, setInviteSearch] = useState("");

  const invitedContacts = useMemo(() => {
    return computeInvitedContacts({
      contacts,
      groups,
      groupMembers,
      invites,
      rsvps,
    });
  }, [contacts, groups, groupMembers, invites, rsvps]);

  const membersByGroupId = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const gm of groupMembers) {
      const list = m.get(gm.group_id) ?? [];
      list.push(gm.contact_id);
      m.set(gm.group_id, list);
    }
    return m;
  }, [groupMembers]);

  const expandedInvitePhones = useMemo(() => {
    const ids = new Set<string>();
    for (const cid of inviteContactIds) ids.add(cid);
    for (const gid of inviteGroupIds) {
      for (const cid of membersByGroupId.get(gid) ?? []) ids.add(cid);
    }
    return Array.from(ids)
      .map((id) => contacts.find((c) => c.id === id)?.phone_e164)
      .filter((x): x is string => Boolean(x));
  }, [inviteContactIds, inviteGroupIds, membersByGroupId, contacts]);

  const whenText = useMemo(() => {
    if (!event) return "";
    const d = new Date(event.starts_at);
    const date = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return `${date} • ${time}`;
  }, [event]);

  const invitePickerItems = useMemo(() => {
    return [
      ...groups.map((g) => ({
        type: "group" as const,
        id: g.id,
        label: g.name,
        sublabel: "Group",
      })),
      ...contacts.map((c) => ({
        type: "contact" as const,
        id: c.id,
        label: `${c.first_name} ${c.last_name}`.trim(),
        sublabel: c.phone_e164,
      })),
    ];
  }, [groups, contacts]);

  const filteredInvitePickerItems = useMemo(() => {
    const q = inviteSearch.trim().toLowerCase();
    if (!q) return invitePickerItems;
    return invitePickerItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.sublabel.toLowerCase().includes(q)
    );
  }, [invitePickerItems, inviteSearch]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      const [eRes, cRes, gRes, invRes, rRes] = await Promise.all([
        fetch(`/api/events/${eventId}`, { cache: "no-store" }),
        fetch("/api/contacts", { cache: "no-store" }),
        fetch("/api/groups", { cache: "no-store" }),
        fetch(`/api/events/${eventId}/invites`, { cache: "no-store" }),
        fetch(`/api/events/${eventId}/rsvps`, { cache: "no-store" }),
      ]);

      if (!eRes.ok || !cRes.ok || !gRes.ok || !invRes.ok || !rRes.ok) {
        if (!cancelled) setError("Failed to load event");
        if (!cancelled) setLoading(false);
        return;
      }

      const eJson = (await eRes.json()) as { event: EventRow };
      const cJson = (await cRes.json()) as { contacts: ContactRow[] };
      const gJson = (await gRes.json()) as { groups: GroupRow[] };
      const invJson = (await invRes.json()) as { invites: InviteRow[] };
      const rJson = (await rRes.json()) as { rsvps: RsvpRow[] };

      // load group members for all groups (simple approach for demo)
      const memberRows: GroupMemberRow[] = [];
      for (const g of gJson.groups) {
        const mRes = await fetch(`/api/groups/${g.id}/members`, { cache: "no-store" });
        if (!mRes.ok) continue;
        const mJson = (await mRes.json()) as { members: string[] };
        for (const cid of mJson.members) memberRows.push({ group_id: g.id, contact_id: cid });
      }

      if (!cancelled) setEvent(eJson.event);
      if (!cancelled) setContacts(cJson.contacts);
      if (!cancelled) setGroups(gJson.groups);
      if (!cancelled) setInvites(invJson.invites);
      if (!cancelled) setRsvps(rJson.rsvps);
      if (!cancelled) setGroupMembers(memberRows);
      if (!cancelled) setLoading(false);

      // Initialize invite modal state from current invites + event template
      const contactIds = new Set(
        (invJson.invites ?? [])
          .filter((i) => i.source === "contact" && i.contact_id)
          .map((i) => i.contact_id as string)
      );
      const groupIds = new Set(
        (invJson.invites ?? [])
          .filter((i) => i.source === "group" && i.group_id)
          .map((i) => i.group_id as string)
      );
      if (!cancelled) setInviteContactIds(contactIds);
      if (!cancelled) setInviteGroupIds(groupIds);
      if (!cancelled) setInviteMessage(eJson.event.message_template ?? "");
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  function toggleInviteContact(id: string, checked: boolean) {
    setInviteContactIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleInviteGroup(id: string, checked: boolean) {
    setInviteGroupIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function applyInvites() {
    if (!event) return;
    setInviteSaving(true);
    setError(null);

    const currentContactIds = new Set(
      invites
        .filter((i) => i.source === "contact" && i.contact_id)
        .map((i) => i.contact_id as string)
    );
    const currentGroupIds = new Set(
      invites
        .filter((i) => i.source === "group" && i.group_id)
        .map((i) => i.group_id as string)
    );

    const toAddContacts = Array.from(inviteContactIds).filter((id) => !currentContactIds.has(id));
    const toRemoveContacts = Array.from(currentContactIds).filter((id) => !inviteContactIds.has(id));
    const toAddGroups = Array.from(inviteGroupIds).filter((id) => !currentGroupIds.has(id));
    const toRemoveGroups = Array.from(currentGroupIds).filter((id) => !inviteGroupIds.has(id));

    for (const cid of toAddContacts) {
      await fetch(`/api/events/${eventId}/invites`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "contact", contactId: cid }),
      });
    }
    for (const cid of toRemoveContacts) {
      await fetch(`/api/events/${eventId}/invites`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "contact", contactId: cid }),
      });
    }
    for (const gid of toAddGroups) {
      await fetch(`/api/events/${eventId}/invites`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "group", groupId: gid }),
      });
    }
    for (const gid of toRemoveGroups) {
      await fetch(`/api/events/${eventId}/invites`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "group", groupId: gid }),
      });
    }

    // Persist message template onto event (same backend; uses existing PATCH)
    await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messageTemplate: inviteMessage }),
    });

    // Refresh invites + event
    const [invRes, eRes] = await Promise.all([
      fetch(`/api/events/${eventId}/invites`, { cache: "no-store" }),
      fetch(`/api/events/${eventId}`, { cache: "no-store" }),
    ]);
    if (invRes.ok) {
      const json = (await invRes.json()) as { invites: InviteRow[] };
      setInvites(json.invites);
    }
    if (eRes.ok) {
      const json = (await eRes.json()) as { event: EventRow };
      setEvent(json.event);
    }

    setInviteSaving(false);
  }

  function sendInviteDraft() {
    if (!event) return;
    if (expandedInvitePhones.length === 0) return;

    const d = new Date(event.starts_at);
    const eventDate = d.toLocaleDateString();
    const eventTime = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const body = renderTemplate(inviteMessage || event.message_template, {
      firstName: "there",
      eventTitle: event.title,
      eventDate,
      eventTime,
      eventDetails: event.details,
    });

    window.location.href = buildSmsHref({ toE164: expandedInvitePhones, body });
  }

  async function onSaveEvent(formData: FormData) {
    if (!event) return;
    setSaving(true);
    setError(null);

    const startsAtLocal = String(formData.get("startsAt") ?? "");
    const startsAt = new Date(startsAtLocal).toISOString();

    const payload = {
      title: String(formData.get("title") ?? ""),
      startsAt,
      details: String(formData.get("details") ?? ""),
      // Edit modal no longer edits message template; keep existing value on save.
      messageTemplate: event.message_template,
    };

    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to save event");
      setSaving(false);
      return;
    }
    setEvent({ ...event, title: payload.title, starts_at: payload.startsAt, details: payload.details, message_template: payload.messageTemplate });
    setSaving(false);
  }

  async function onDeleteEvent() {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to delete event");
      setSaving(false);
      return;
    }
    router.push("/events");
  }

  async function setRsvp(contactId: string, status: RsvpStatus) {
    setError(null);
    const res = await fetch(`/api/events/${eventId}/rsvps`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contactId, status }),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to update RSVP");
      return;
    }
    setRsvps((prev) => {
      const next = prev.filter((r) => r.contact_id !== contactId);
      next.push({ contact_id: contactId, status });
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={loading ? "Event" : event?.title ?? "Event"}
        description=""
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditOpen(true)} disabled={!event}>
              Edit
            </Button>
          </div>
        }
      >
        {loading ? (
          <div className="text-sm text-zinc-700">Loading...</div>
        ) : event ? (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="text-sm text-zinc-700" suppressHydrationWarning>
                <span className="font-medium text-zinc-900">When:</span> {whenText}
              </div>
              {event.details ? (
                <div className="text-sm text-zinc-700">
                  <span className="font-medium text-zinc-900">Details:</span>{" "}
                  {event.details}
                </div>
              ) : (
                <div className="text-sm text-zinc-700">
                  <span className="font-medium text-zinc-900">Details:</span>{" "}
                  <span className="text-zinc-500">None</span>
                </div>
              )}
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button type="button" variant="danger" onClick={onDeleteEvent} disabled={saving}>
                Delete
              </Button>
              <Button type="button" onClick={() => setIsInviteOpen(true)} disabled={saving}>
                Invite
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-zinc-700">Not found.</div>
        )}
      </Card>

      <Card title="RSVPs" description="Expanded invited contacts list (includes group members).">
        {invitedContacts.length === 0 ? (
          <div className="text-sm text-zinc-700">No invited contacts yet.</div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {invitedContacts.map((row) => (
              <li key={row.contact.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {row.contact.first_name} {row.contact.last_name}
                    <span className="text-zinc-600"> • {row.contact.phone_e164}</span>
                  </div>
                  <div className="truncate text-xs text-zinc-600">
                    Via: {row.invitedVia.map((v) => v.label).join(", ")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
                    value={row.status}
                    onChange={(e) => setRsvp(row.contact.id, e.target.value as RsvpStatus)}
                  >
                    {RSVP_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        title="Invite"
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      >
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl border border-zinc-200">
            <div className="border-b border-zinc-100 p-4 text-sm font-medium">
              Contacts & Groups ({inviteContactIds.size + inviteGroupIds.size} selected)
            </div>
            <div className="p-4">
              <div className="mb-3">
                <Input
                  placeholder="Search contacts & groups…"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                />
              </div>

              {/* Single-column mixed list */}
              <ul className="max-h-72 overflow-auto pr-2">
                {filteredInvitePickerItems.map((item) => {
                    const checked =
                      item.type === "contact"
                        ? inviteContactIds.has(item.id)
                        : inviteGroupIds.has(item.id);
                    return (
                      <li key={`${item.type}:${item.id}`} className="py-1">
                        <label className="flex items-center gap-3 text-sm">
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={checked}
                            onChange={(e) => {
                              if (item.type === "contact")
                                toggleInviteContact(item.id, e.target.checked);
                              else toggleInviteGroup(item.id, e.target.checked);
                            }}
                          />
                          <span className="min-w-0 truncate">
                            {item.label}
                            <span className="text-zinc-600"> • {item.sublabel}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
              </ul>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inviteMessage">Message to send (editable)</Label>
            <Textarea
              id="inviteMessage"
              value={inviteMessage}
              onChange={(e) => setInviteMessage(e.target.value)}
            />
            <div className="text-xs text-zinc-600">
              Tokens:{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px]">
                {"{{firstName}}"}
              </code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px]">
                {"{{eventTitle}}"}
              </code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px]">
                {"{{eventDate}}"}
              </code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px]">
                {"{{eventTime}}"}
              </code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 text-[11px]">
                {"{{eventDetails}}"}
              </code>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              disabled={expandedInvitePhones.length === 0}
              onClick={sendInviteDraft}
            >
              Send
            </Button>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" disabled className="h-4 w-4" /> cc to Kyle
              </label>
              <Button type="button" variant="secondary" onClick={applyInvites} disabled={inviteSaving}>
                {inviteSaving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        title="Edit event"
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
      >
        {event ? (
          <form
            action={async (formData) => {
              await onSaveEvent(formData);
              setIsEditOpen(false);
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue={event.title} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startsAt">Date & time</Label>
              <Input
                id="startsAt"
                name="startsAt"
                type="datetime-local"
                defaultValue={toDatetimeLocalValue(event.starts_at)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="details">Details</Label>
              <Textarea id="details" name="details" defaultValue={event.details} />
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <div className="flex items-center justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="text-sm text-zinc-700">Load an event to edit.</div>
        )}
      </Modal>
    </div>
  );
}

