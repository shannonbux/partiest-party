import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";

const addSchema = z.object({
  contactId: z.string().uuid(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: groupId } = await params;
    const rows = getDb()
      .prepare(`select contact_id from group_members where group_id = ?`)
      .all(groupId) as Array<{ contact_id: string }>;
    return NextResponse.json({ members: rows.map((r) => r.contact_id) });
  } catch (e) {
    if (e instanceof HttpError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return NextResponse.json({ error: "Unknown error" }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: groupId } = await params;
    const body = addSchema.parse(await req.json());
    try {
      getDb()
        .prepare(
          `insert or ignore into group_members (group_id, contact_id) values (?, ?)`
        )
        .run(groupId, body.contactId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to add member";
      throw new HttpError(400, msg);
    }
    return NextResponse.json({ ok: true }, { status: 201 });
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
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: groupId } = await params;
    const body = addSchema.parse(await req.json());
    getDb()
      .prepare(
        `delete from group_members where group_id = ? and contact_id = ?`
      )
      .run(groupId, body.contactId);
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
