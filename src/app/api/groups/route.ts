import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";

const createSchema = z.object({
  name: z.string().trim().min(1),
});

export async function GET() {
  const rows = getDb()
    .prepare(
      `select id, name, created_at, updated_at
       from groups order by lower(name) asc`
    )
    .all();
  return NextResponse.json({ groups: rows });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const id = crypto.randomUUID();
    try {
      getDb()
        .prepare(`insert into groups (id, name) values (?, ?)`)
        .run(id, body.name);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to insert group";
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
