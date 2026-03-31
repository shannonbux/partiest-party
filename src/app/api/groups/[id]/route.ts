import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = db();
    const { data, error } = await supabase
      .from("groups")
      .select("id, name, created_at, updated_at")
      .eq("id", id)
      .single();

    if (error) throw new HttpError(404, error.message);
    return NextResponse.json({ group: data });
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
    if (body.name === undefined) throw new HttpError(400, "No updates provided");

    const supabase = db();
    const { error } = await supabase
      .from("groups")
      .update({ name: body.name })
      .eq("id", id);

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
    const { error } = await supabase.from("groups").delete().eq("id", id);
    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

