import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import type { RsvpStatus } from "@/lib/types";

const querySchema = z.object({
  status: z
    .enum(["yes", "no", "maybe", "next_time", "not_responded"])
    .optional() as z.ZodType<RsvpStatus | undefined>,
  min: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().optional(),
});

type ContactStatsRow = {
  contact_id: string;
  first_name: string;
  last_name: string;
  phone_e164: string;
  note: string;
  yes_count: number;
  no_count: number;
  maybe_count: number;
  next_time_count: number;
  not_responded_count: number;
};

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const parsed = querySchema.parse({
      status: url.searchParams.get("status") ?? undefined,
      min: url.searchParams.get("min") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
    });

    const supabase = db();
    const { data, error } = await supabase
      .from("contact_rsvp_counts")
      .select(
        "contact_id, first_name, last_name, phone_e164, note, yes_count, no_count, maybe_count, next_time_count, not_responded_count"
      );

    if (error) throw new HttpError(500, error.message);
    let rows = (data ?? []) as ContactStatsRow[];

    if (parsed.q) {
      const q = parsed.q.toLowerCase();
      rows = rows.filter((r) => {
        const name = `${r.first_name} ${r.last_name}`.trim().toLowerCase();
        return (
          name.includes(q) ||
          r.phone_e164.toLowerCase().includes(q) ||
          (r.note ?? "").toLowerCase().includes(q)
        );
      });
    }

    if (parsed.status && parsed.min !== undefined) {
      const min = parsed.min;
      rows = rows.filter((r) => {
        const count =
          parsed.status === "yes"
            ? r.yes_count
            : parsed.status === "no"
              ? r.no_count
              : parsed.status === "maybe"
                ? r.maybe_count
                : parsed.status === "next_time"
                  ? r.next_time_count
                  : r.not_responded_count;
        return count >= min;
      });
    }

    rows.sort((a, b) => {
      const an = `${a.first_name} ${a.last_name}`.trim().toLowerCase();
      const bn = `${b.first_name} ${b.last_name}`.trim().toLowerCase();
      return an.localeCompare(bn);
    });

    return NextResponse.json({ contacts: rows });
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

