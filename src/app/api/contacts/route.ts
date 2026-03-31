import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { normalizePhoneToE164 } from "@/lib/phone";

const createSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().optional().default(""),
  phone: z.string().trim().min(1),
  note: z.string().optional().default(""),
});

export async function GET() {
  const supabase = db();
  const { data, error } = await supabase
    .from("contacts")
    .select("id, first_name, last_name, phone_e164, note, created_at, updated_at")
    .order("first_name", { ascending: true })
    .order("last_name", { ascending: true });

  if (error) throw new HttpError(500, error.message);
  return NextResponse.json({ contacts: data ?? [] });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const phoneE164 = normalizePhoneToE164(body.phone);
    if (!phoneE164) throw new HttpError(400, "Invalid phone number");

    const supabase = db();
    const { data, error } = await supabase
      .from("contacts")
      .insert({
        first_name: body.firstName,
        last_name: body.lastName ?? "",
        phone_e164: phoneE164,
        note: body.note ?? "",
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

