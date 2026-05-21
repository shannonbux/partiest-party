import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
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
    const row = getDb()
      .prepare(
        `select id, title, starts_at, details, message_template, created_at, updated_at
         from events where id = ?`
      )
      .get(id);
    if (!row) throw new HttpError(404, "Event not found");
    return NextResponse.json({ event: row });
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

    if (body.title !== undefined) {
      sets.push("title = ?");
      values.push(body.title.trim());
    }
    if (body.startsAt !== undefined) {
      sets.push("starts_at = ?");
      values.push(body.startsAt);
    }
    if (body.details !== undefined) {
      sets.push("details = ?");
      values.push(body.details ?? "");
    }
    if (body.messageTemplate !== undefined) {
      sets.push("message_template = ?");
      values.push(body.messageTemplate ?? "");
    }

    if (sets.length === 0) {
      throw new HttpError(400, "No updates provided");
    }

    values.push(id);
    try {
      getDb()
        .prepare(`update events set ${sets.join(", ")} where id = ?`)
        .run(...values);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to update event";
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
    getDb().prepare(`delete from events where id = ?`).run(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}
