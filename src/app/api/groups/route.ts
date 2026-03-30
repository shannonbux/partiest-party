import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";

const createSchema = z.object({
  name: z.string().trim().min(1),
});

export async function GET() {
  const supabase = db();
  const { data, error } = await supabase
    .from("groups")
    .select("id, name, created_at, updated_at")
    .order("name", { ascending: true });

  if (error) throw new HttpError(500, error.message);
  return NextResponse.json({ groups: data ?? [] });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const supabase = db();
    const { data, error } = await supabase
      .from("groups")
      .insert({ name: body.name })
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

