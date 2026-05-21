import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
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
    const row = getDb()
      .prepare(
        `select id, first_name, last_name, phone_e164, note, created_at, updated_at
         from contacts where id = ?`
      )
      .get(id);
    if (!row) throw new HttpError(404, "Contact not found");
    return NextResponse.json({ contact: row });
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

    const sets: string[] = [];
    const values: unknown[] = [];

    if (body.firstName !== undefined) {
      sets.push("first_name = ?");
      values.push(body.firstName.trim());
    }
    if (body.lastName !== undefined) {
      sets.push("last_name = ?");
      values.push(body.lastName.trim());
    }
    if (body.note !== undefined) {
      sets.push("note = ?");
      values.push(body.note ?? "");
    }
    if (body.phone !== undefined) {
      const phoneE164 = normalizePhoneToE164(body.phone);
      if (!phoneE164) throw new HttpError(400, "Invalid phone number");
      sets.push("phone_e164 = ?");
      values.push(phoneE164);
    }

    if (sets.length === 0) {
      throw new HttpError(400, "No updates provided");
    }

    values.push(id);
    try {
      getDb()
        .prepare(`update contacts set ${sets.join(", ")} where id = ?`)
        .run(...values);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to update contact";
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

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    getDb().prepare("delete from contacts where id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}
