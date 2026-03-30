import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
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
    const supabase = db();
    const { data, error } = await supabase
      .from("event_invites")
      .select("id, source, contact_id, group_id, created_at")
      .eq("event_id", eventId)
      .order("created_at", { ascending: true });

    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ invites: data ?? [] });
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

    const supabase = db();
    const { data, error } = await supabase
      .from("event_invites")
      .insert({
        event_id: eventId,
        source: body.source,
        contact_id: body.source === "contact" ? body.contactId : null,
        group_id: body.source === "group" ? body.groupId : null,
      })
      .select("id")
      .single();

    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ id: data.id }, { status: 201 });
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
    const supabase = db();

    let q = supabase.from("event_invites").delete().eq("event_id", eventId);
    if (body.source === "contact") {
      if (!body.contactId) throw new HttpError(400, "contactId required");
      q = q.eq("contact_id", body.contactId);
    } else {
      if (!body.groupId) throw new HttpError(400, "groupId required");
      q = q.eq("group_id", body.groupId);
    }

    const { error } = await q;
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

