import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";
import type { RsvpStatus } from "@/lib/types";

const upsertSchema = z.object({
  contactId: z.string().uuid(),
  status: z.enum(["yes", "no", "maybe", "next_time", "not_responded"]) as z.ZodType<RsvpStatus>,
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const rows = getDb()
      .prepare(
        `select event_id, contact_id, status, updated_at
         from event_rsvps where event_id = ?`
      )
      .all(eventId);
    return NextResponse.json({ rsvps: rows });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await params;
    const body = upsertSchema.parse(await req.json());
    const now = new Date().toISOString();

    try {
      getDb()
        .prepare(
          `insert into event_rsvps (event_id, contact_id, status, updated_at)
           values (?, ?, ?, ?)
           on conflict(event_id, contact_id) do update set
             status = excluded.status,
             updated_at = excluded.updated_at`
        )
        .run(eventId, body.contactId, body.status, now);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to upsert rsvp";
      throw new HttpError(400, msg);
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
