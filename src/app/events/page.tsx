import { Card } from "@/components/ui/Card";
import { getDb } from "@/lib/db";
import { EventsLayout } from "@/components/EventsLayout";

export const dynamic = "force-dynamic";

type EventRow = { id: string; title: string; starts_at: string; details: string };

export default async function EventsPage() {
  const db = getDb();
  const events = db
    .prepare(
      `select id, title, starts_at, details from events order by starts_at desc`
    )
    .all() as EventRow[];

  const rsvpRows = db
    .prepare(`select event_id, status from event_rsvps`)
    .all() as Array<{ event_id: string; status: string }>;

  const rsvpCountsByEventId: Record<
    string,
    { yes: number; no: number; regrets: number; notResponded: number }
  > = {};
  for (const row of rsvpRows) {
    const existing =
      rsvpCountsByEventId[row.event_id] ?? (rsvpCountsByEventId[row.event_id] = {
        yes: 0,
        no: 0,
        regrets: 0,
        notResponded: 0,
      });
    if (row.status === "yes") existing.yes += 1;
    else if (row.status === "no") existing.no += 1;
    else if (row.status === "next_time") existing.regrets += 1;
    else if (row.status === "not_responded") existing.notResponded += 1;
  }

  return (
    <div className="flex flex-col gap-6">
      <Card title="Partiest" description="Events">
        <EventsLayout
          events={events}
          rsvpCountsByEventId={rsvpCountsByEventId}
        />
      </Card>
    </div>
  );
}
