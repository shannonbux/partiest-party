import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { normalizePhoneToE164 } from "@/lib/phone";

const createSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().optional().default(""),
  phone: z.string().trim().min(1),
  note: z.string().optional().default(""),
});

export async function GET() {
  const rows = getDb()
    .prepare(
      `select id, first_name, last_name, phone_e164, note, created_at, updated_at
       from contacts
       order by lower(first_name) asc, lower(last_name) asc`
    )
    .all();
  return NextResponse.json({ contacts: rows });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const phoneE164 = normalizePhoneToE164(body.phone);
    if (!phoneE164) throw new HttpError(400, "Invalid phone number");

    const id = crypto.randomUUID();
    try {
      getDb()
        .prepare(
          `insert into contacts (id, first_name, last_name, phone_e164, note)
           values (?, ?, ?, ?, ?)`
        )
        .run(id, body.firstName, body.lastName ?? "", phoneE164, body.note ?? "");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to insert contact";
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
