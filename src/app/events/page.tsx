import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import Link from "next/link";
import { db, isSupabaseConfigured } from "@/lib/db";
import { isSchemaMissingError } from "@/lib/supabase-errors";
import { DatabaseSetupCard } from "@/components/DatabaseSetupCard";

type EventRow = { id: string; title: string; starts_at: string; details: string };

export default async function EventsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex flex-col gap-6">
        <Card
          title="Setup required"
          description="Supabase env vars are missing, so the app can’t load events yet."
        >
          <ol className="list-decimal pl-5 text-sm text-zinc-700">
            <li>
              Copy <code>.env.example</code> to <code>.env.local</code>
            </li>
            <li>
              Set <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code>
            </li>
            <li>
              Restart the dev server
            </li>
          </ol>
        </Card>
      </div>
    );
  }

  const supabase = db();
  const { data, error } = await supabase
    .from("events")
    .select("id, title, starts_at, details")
    .order("starts_at", { ascending: false });
  if (error) {
    if (isSchemaMissingError(error.message)) return <DatabaseSetupCard />;
    throw new Error(error.message);
  }
  const events = (data ?? []) as EventRow[];

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Events"
        description="Create events, invite contacts and groups, and track RSVP."
        actions={<ButtonLink href="/events/new">New event</ButtonLink>}
      >
        {events.length === 0 ? (
          <div className="text-sm text-zinc-700">No events yet.</div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{e.title}</div>
                  <div className="truncate text-sm text-zinc-700">
                    {new Date(e.starts_at).toLocaleString()}
                    {e.details ? ` • ${e.details}` : ""}
                  </div>
                </div>
                <Link
                  className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                  href={`/events/${e.id}`}
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

