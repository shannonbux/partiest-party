"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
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
  { value: "next_time", label: "Next time" },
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

  const [inviteContactId, setInviteContactId] = useState<string>("");
  const [inviteGroupId, setInviteGroupId] = useState<string>("");

  const invitedContacts = useMemo(() => {
    return computeInvitedContacts({
      contacts,
      groups,
      groupMembers,
      invites,
      rsvps,
    });
  }, [contacts, groups, groupMembers, invites, rsvps]);

  const smsPreview = useMemo(() => {
    if (!event) return null;
    const example = invitedContacts[0]?.contact;
    const d = new Date(event.starts_at);
    const eventDate = d.toLocaleDateString();
    const eventTime = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const body = renderTemplate(event.message_template, {
      firstName: example?.first_name ?? "Friend",
      eventTitle: event.title,
      eventDate,
      eventTime,
      eventDetails: event.details,
    });
    return { exampleName: example ? `${example.first_name} ${example.last_name}`.trim() : "Example", body };
  }, [event, invitedContacts]);

  const smsHref = useMemo(() => {
    if (!event) return null;
    const to = invitedContacts.map((x) => x.contact.phone_e164);
    if (to.length === 0) return null;
    const d = new Date(event.starts_at);
    const eventDate = d.toLocaleDateString();
    const eventTime = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    // For multi-recipient, we render with a generic greeting.
    const body = renderTemplate(event.message_template, {
      firstName: "there",
      eventTitle: event.title,
      eventDate,
      eventTime,
      eventDetails: event.details,
    });
    return buildSmsHref({ toE164: to, body });
  }, [event, invitedContacts]);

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
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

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
      messageTemplate: String(formData.get("messageTemplate") ?? ""),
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

  async function addInvite(source: "contact" | "group", id: string) {
    setError(null);
    const payload =
      source === "contact"
        ? { source, contactId: id }
        : { source, groupId: id };

    const res = await fetch(`/api/events/${eventId}/invites`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to add invite");
      return;
    }
    const refreshed = await fetch(`/api/events/${eventId}/invites`, { cache: "no-store" });
    if (refreshed.ok) {
      const json = (await refreshed.json()) as { invites: InviteRow[] };
      setInvites(json.invites);
    }
  }

  async function removeInvite(source: "contact" | "group", id: string) {
    setError(null);
    const payload =
      source === "contact"
        ? { source, contactId: id }
        : { source, groupId: id };

    const res = await fetch(`/api/events/${eventId}/invites`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Failed to remove invite");
      return;
    }
    const refreshed = await fetch(`/api/events/${eventId}/invites`, { cache: "no-store" });
    if (refreshed.ok) {
      const json = (await refreshed.json()) as { invites: InviteRow[] };
      setInvites(json.invites);
    }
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

  const contactInviteIds = useMemo(() => {
    return new Set(invites.filter((i) => i.source === "contact" && i.contact_id).map((i) => i.contact_id as string));
  }, [invites]);
  const groupInviteIds = useMemo(() => {
    return new Set(invites.filter((i) => i.source === "group" && i.group_id).map((i) => i.group_id as string));
  }, [invites]);

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={loading ? "Event" : event?.title ?? "Event"}
        description="Edit event details, manage invites, and track RSVPs."
        actions={<ButtonLink href="/events">Back</ButtonLink>}
      >
        {loading ? (
          <div className="text-sm text-zinc-700">Loading...</div>
        ) : event ? (
          <form action={onSaveEvent} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" defaultValue={event.title} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startsAt">Date & time</Label>
              <Input id="startsAt" name="startsAt" type="datetime-local" defaultValue={toDatetimeLocalValue(event.starts_at)} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="details">Details</Label>
              <Textarea id="details" name="details" defaultValue={event.details} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="messageTemplate">Message template</Label>
              <Textarea id="messageTemplate" name="messageTemplate" defaultValue={event.message_template} />
              <div className="text-xs text-zinc-600">
                Placeholders: {"{firstName}"} {"{eventTitle}"} {"{eventDate}"} {"{eventTime}"} {"{eventDetails}"}
              </div>
            </div>
            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button type="button" variant="danger" onClick={onDeleteEvent} disabled={saving}>
                Delete event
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

      <Card title="Invites" description="Invite contacts and/or entire groups.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="text-sm font-medium">Invite contact</div>
            <div className="flex gap-2">
              <select
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm"
                value={inviteContactId}
                onChange={(e) => setInviteContactId(e.target.value)}
              >
                <option value="">Select a contact…</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first_name} {c.last_name} ({c.phone_e164})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                disabled={!inviteContactId}
                onClick={() => {
                  void addInvite("contact", inviteContactId);
                  setInviteContactId("");
                }}
              >
                Add
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="text-sm font-medium">Invite group</div>
            <div className="flex gap-2">
              <select
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm"
                value={inviteGroupId}
                onChange={(e) => setInviteGroupId(e.target.value)}
              >
                <option value="">Select a group…</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                disabled={!inviteGroupId}
                onClick={() => {
                  void addInvite("group", inviteGroupId);
                  setInviteGroupId("");
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200">
            <div className="border-b border-zinc-100 p-4 text-sm font-medium">
              Invited contacts (direct)
            </div>
            <div className="p-4">
              {Array.from(contactInviteIds).length === 0 ? (
                <div className="text-sm text-zinc-700">None</div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {Array.from(contactInviteIds).map((cid) => {
                    const c = contacts.find((x) => x.id === cid);
                    if (!c) return null;
                    return (
                      <li key={cid} className="flex items-center justify-between gap-3">
                        <div className="min-w-0 truncate text-sm">
                          {c.first_name} {c.last_name}{" "}
                          <span className="text-zinc-600">• {c.phone_e164}</span>
                        </div>
                        <button
                          type="button"
                          className="text-sm font-medium text-red-700 underline underline-offset-4"
                          onClick={() => void removeInvite("contact", cid)}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200">
            <div className="border-b border-zinc-100 p-4 text-sm font-medium">
              Invited groups
            </div>
            <div className="p-4">
              {Array.from(groupInviteIds).length === 0 ? (
                <div className="text-sm text-zinc-700">None</div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {Array.from(groupInviteIds).map((gid) => {
                    const g = groups.find((x) => x.id === gid);
                    if (!g) return null;
                    return (
                      <li key={gid} className="flex items-center justify-between gap-3">
                        <div className="min-w-0 truncate text-sm">{g.name}</div>
                        <button
                          type="button"
                          className="text-sm font-medium text-red-700 underline underline-offset-4"
                          onClick={() => void removeInvite("group", gid)}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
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

      <Card
        title="Send SMS"
        description="Opens your phone’s Messages app with a prefilled draft."
      >
        {event ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="text-xs font-medium text-zinc-700">Preview ({smsPreview?.exampleName ?? "Example"})</div>
              <div className="mt-2 whitespace-pre-wrap text-sm text-zinc-900">
                {smsPreview?.body ?? "Add invites to preview a personalized message."}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-zinc-600">
                Recipients: {invitedContacts.length}
              </div>
              {smsHref ? (
                <a
                  href={smsHref}
                  className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Send from phone
                </a>
              ) : (
                <div className="text-sm text-zinc-700">
                  Invite at least one contact to enable sending.
                </div>
              )}
            </div>
            <div className="text-xs text-zinc-600">
              Note: multi-recipient messages use a generic greeting; for truly personalized texts, send one-at-a-time (we can add that next).
            </div>
          </div>
        ) : (
          <div className="text-sm text-zinc-700">Load an event to send.</div>
        )}
      </Card>
    </div>
  );
}

