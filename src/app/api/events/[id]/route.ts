import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";

const updateSchema = z.object({
  title: z.string().trim().min(1).optional(),
  startsAt: z.string().datetime().optional(),
  details: z.string().optional(),
  messageTemplate: z.string().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = db();
    const { data, error } = await supabase
      .from("events")
      .select("id, title, starts_at, details, message_template, created_at, updated_at")
      .eq("id", id)
      .single();

    if (error) throw new HttpError(404, error.message);
    return NextResponse.json({ event: data });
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
    const { id } = await params;
    const body = updateSchema.parse(await req.json());
    const updates: Record<string, unknown> = {};

    if (body.title !== undefined) updates.title = body.title.trim();
    if (body.startsAt !== undefined) updates.starts_at = body.startsAt;
    if (body.details !== undefined) updates.details = body.details ?? "";
    if (body.messageTemplate !== undefined)
      updates.message_template = body.messageTemplate ?? "";

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, "No updates provided");
    }

    const supabase = db();
    const { error } = await supabase.from("events").update(updates).eq("id", id);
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

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = db();
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

