import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";

const addInviteSchema = z.object({
  source: z.enum(["contact", "group"]),
  contactId: z.string().uuid().optional(),
  groupId: z.string().uuid().optional(),
});

const removeInviteSchema = addInviteSchema;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const rows = getDb()
      .prepare(
        `select id, source, contact_id, group_id, created_at
         from event_invites
         where event_id = ?
         order by created_at asc`
      )
      .all(eventId);
    return NextResponse.json({ invites: rows });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const body = addInviteSchema.parse(await req.json());
    if (body.source === "contact" && !body.contactId)
      throw new HttpError(400, "contactId required");
    if (body.source === "group" && !body.groupId)
      throw new HttpError(400, "groupId required");

    const id = crypto.randomUUID();
    const contactId = body.source === "contact" ? body.contactId : null;
    const groupId = body.source === "group" ? body.groupId : null;

    try {
      getDb()
        .prepare(
          `insert into event_invites (id, event_id, source, contact_id, group_id)
           values (?, ?, ?, ?, ?)`
        )
        .run(id, eventId, body.source, contactId, groupId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to insert invite";
      throw new HttpError(400, msg);
    }
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const body = removeInviteSchema.parse(await req.json());

    if (body.source === "contact") {
      if (!body.contactId) throw new HttpError(400, "contactId required");
      getDb()
        .prepare(
          `delete from event_invites where event_id = ? and contact_id = ?`
        )
        .run(eventId, body.contactId);
    } else {
      if (!body.groupId) throw new HttpError(400, "groupId required");
      getDb()
        .prepare(
          `delete from event_invites where event_id = ? and group_id = ?`
        )
        .run(eventId, body.groupId);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}
