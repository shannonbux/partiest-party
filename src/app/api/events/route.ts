import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";

const createSchema = z.object({
  title: z.string().trim().min(1),
  startsAt: z.string().datetime(),
  details: z.string().optional().default(""),
});

export async function GET() {
  const supabase = db();
  const { data, error } = await supabase
    .from("events")
    .select("id, title, starts_at, details, message_template, created_at, updated_at")
    .order("starts_at", { ascending: false });

  if (error) throw new HttpError(500, error.message);
  return NextResponse.json({ events: data ?? [] });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const supabase = db();
    const { data, error } = await supabase
      .from("events")
      .insert({
        title: body.title,
        starts_at: body.startsAt,
        details: body.details ?? "",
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

