import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { normalizePhoneToE164 } from "@/lib/phone";

const updateSchema = z.object({
  firstName: z.string().trim().min(1).optional(),
  lastName: z.string().trim().optional(),
  phone: z.string().trim().min(1).optional(),
  note: z.string().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = db();
    const { data, error } = await supabase
      .from("contacts")
      .select("id, first_name, last_name, phone_e164, note, created_at, updated_at")
      .eq("id", id)
      .single();

    if (error) throw new HttpError(404, error.message);
    return NextResponse.json({ contact: data });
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

    if (body.firstName !== undefined) updates.first_name = body.firstName.trim();
    if (body.lastName !== undefined) updates.last_name = body.lastName.trim();
    if (body.note !== undefined) updates.note = body.note ?? "";
    if (body.phone !== undefined) {
      const phoneE164 = normalizePhoneToE164(body.phone);
      if (!phoneE164) throw new HttpError(400, "Invalid phone number");
      updates.phone_e164 = phoneE164;
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, "No updates provided");
    }

    const supabase = db();
    const { error } = await supabase.from("contacts").update(updates).eq("id", id);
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
    const { error } = await supabase.from("contacts").delete().eq("id", id);
    if (error) throw new HttpError(400, error.message);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

