import type { RsvpStatus } from "@/lib/types";

export type Contact = {
  id: string;
  first_name: string;
  last_name: string;
  phone_e164: string;
  note?: string;
};

export type Group = { id: string; name: string };

export type GroupMemberRow = { group_id: string; contact_id: string };

export type EventInviteRow = {
  id: string;
  source: "contact" | "group";
  contact_id: string | null;
  group_id: string | null;
};

export type EventRsvpRow = { contact_id: string; status: RsvpStatus };

export type InvitedContact = {
  contact: Contact;
  status: RsvpStatus;
  invitedVia: Array<{ source: "contact" | "group"; id: string; label: string }>;
};

export function computeInvitedContacts(args: {
  contacts: Contact[];
  groups: Group[];
  groupMembers: GroupMemberRow[];
  invites: EventInviteRow[];
  rsvps: EventRsvpRow[];
}): InvitedContact[] {
  const contactById = new Map(args.contacts.map((c) => [c.id, c]));
  const groupById = new Map(args.groups.map((g) => [g.id, g]));
  const membersByGroup = new Map<string, string[]>();
  for (const gm of args.groupMembers) {
    const list = membersByGroup.get(gm.group_id) ?? [];
    list.push(gm.contact_id);
    membersByGroup.set(gm.group_id, list);
  }

  const statusByContact = new Map(args.rsvps.map((r) => [r.contact_id, r.status]));

  const invited = new Map<string, InvitedContact>();

  for (const inv of args.invites) {
    if (inv.source === "contact" && inv.contact_id) {
      const contact = contactById.get(inv.contact_id);
      if (!contact) continue;
      const existing = invited.get(contact.id);
      const via = { source: "contact" as const, id: contact.id, label: "Direct" };
      if (existing) {
        existing.invitedVia.push(via);
      } else {
        invited.set(contact.id, {
          contact,
          status: statusByContact.get(contact.id) ?? "not_responded",
          invitedVia: [via],
        });
      }
    }

    if (inv.source === "group" && inv.group_id) {
      const group = groupById.get(inv.group_id);
      const memberIds = membersByGroup.get(inv.group_id) ?? [];
      for (const contactId of memberIds) {
        const contact = contactById.get(contactId);
        if (!contact) continue;
        const existing = invited.get(contact.id);
        const via = {
          source: "group" as const,
          id: inv.group_id,
          label: group?.name ?? "Group",
        };
        if (existing) {
          existing.invitedVia.push(via);
        } else {
          invited.set(contact.id, {
            contact,
            status: statusByContact.get(contact.id) ?? "not_responded",
            invitedVia: [via],
          });
        }
      }
    }
  }

  return Array.from(invited.values()).sort((a, b) => {
    const aName = `${a.contact.first_name} ${a.contact.last_name}`.trim().toLowerCase();
    const bName = `${b.contact.first_name} ${b.contact.last_name}`.trim().toLowerCase();
    return aName.localeCompare(bName);
  });
}

