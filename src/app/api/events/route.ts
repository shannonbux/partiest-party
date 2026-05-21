import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";

const createSchema = z.object({
  title: z.string().trim().min(1),
  startsAt: z.string().datetime(),
  details: z.string().optional().default(""),
  messageTemplate: z.string().optional(),
});

export async function GET() {
  const rows = getDb()
    .prepare(
      `select id, title, starts_at, details, message_template, created_at, updated_at
       from events order by starts_at desc`
    )
    .all();
  return NextResponse.json({ events: rows });
}

export async function POST(req: Request) {
  try {
    const body = createSchema.parse(await req.json());
    const id = crypto.randomUUID();

    try {
      if (body.messageTemplate) {
        getDb()
          .prepare(
            `insert into events (id, title, starts_at, details, message_template)
             values (?, ?, ?, ?, ?)`
          )
          .run(id, body.title, body.startsAt, body.details ?? "", body.messageTemplate);
      } else {
        getDb()
          .prepare(
            `insert into events (id, title, starts_at, details) values (?, ?, ?, ?)`
          )
          .run(id, body.title, body.startsAt, body.details ?? "");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to insert event";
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
