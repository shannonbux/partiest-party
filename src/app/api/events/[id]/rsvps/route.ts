import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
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
    const supabase = db();
    const { data, error } = await supabase
      .from("event_rsvps")
      .select("event_id, contact_id, status, updated_at")
      .eq("event_id", eventId);

    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ rsvps: data ?? [] });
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
    const supabase = db();
    const { error } = await supabase.from("event_rsvps").upsert(
      {
        event_id: eventId,
        contact_id: body.contactId,
        status: body.status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "event_id,contact_id" }
    );

    if (error) throw new HttpError(400, error.message);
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

