import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { db, isSupabaseConfigured } from "@/lib/db";
import { isSchemaMissingError } from "@/lib/supabase-errors";
import { DatabaseSetupCard } from "@/components/DatabaseSetupCard";

type ContactRow = {
  id: string;
  first_name: string;
  last_name: string;
  phone_e164: string;
  note: string;
};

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

const STATUS_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "maybe", label: "Maybe" },
  { value: "next_time", label: "Next time" },
  { value: "not_responded", label: "Not responded" },
] as const;

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; min?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex flex-col gap-6">
        <Card
          title="Setup required"
          description="Supabase env vars are missing, so the app can’t load contacts yet."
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

  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const status = sp.status ?? "";
  const min = sp.min ?? "";

  const supabase = db();
  const { data, error } = await supabase
    .from("contact_rsvp_counts")
    .select(
      "contact_id, first_name, last_name, phone_e164, note, yes_count, no_count, maybe_count, next_time_count, not_responded_count"
    );

  if (error) {
    if (isSchemaMissingError(error.message)) return <DatabaseSetupCard />;
    throw new Error(error.message);
  }
  let rows = (data ?? []) as ContactStatsRow[];

  if (q) {
    const lower = q.toLowerCase();
    rows = rows.filter((r) => {
      const name = `${r.first_name} ${r.last_name}`.trim().toLowerCase();
      return (
        name.includes(lower) ||
        r.phone_e164.toLowerCase().includes(lower) ||
        (r.note ?? "").toLowerCase().includes(lower)
      );
    });
  }

  const minNum = min ? Number(min) : null;
  if (
    status &&
    Number.isFinite(minNum) &&
    (STATUS_OPTIONS as readonly { value: string; label: string }[]).some(
      (s) => s.value === status
    )
  ) {
    rows = rows.filter((r) => {
      const count =
        status === "yes"
          ? r.yes_count
          : status === "no"
            ? r.no_count
            : status === "maybe"
              ? r.maybe_count
              : status === "next_time"
                ? r.next_time_count
                : r.not_responded_count;
      return count >= (minNum ?? 0);
    });
  }

  rows.sort((a, b) => {
    const an = `${a.first_name} ${a.last_name}`.trim().toLowerCase();
    const bn = `${b.first_name} ${b.last_name}`.trim().toLowerCase();
    return an.localeCompare(bn);
  });

  const contacts: ContactRow[] = rows.map((r) => ({
    id: r.contact_id,
    first_name: r.first_name,
    last_name: r.last_name,
    phone_e164: r.phone_e164,
    note: r.note,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Contacts"
        description="Create and manage contacts (name, phone, note) and filter by RSVP history."
        actions={<ButtonLink href="/contacts/new">New contact</ButtonLink>}
      >
        <form className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-zinc-700">Search</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Name, phone, note…"
              className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-zinc-700">RSVP status</span>
            <select
              name="status"
              defaultValue={status}
              className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
            >
              <option value="">Any</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-zinc-700">Min count</span>
            <input
              name="min"
              type="number"
              min={0}
              defaultValue={min}
              placeholder="e.g. 2"
              className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm"
            />
          </label>
          <div className="sm:col-span-3 flex items-center justify-end gap-3">
            <ButtonLink href="/contacts" className="justify-center">
              Clear
            </ButtonLink>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Apply filters
            </button>
          </div>
        </form>

        {contacts.length === 0 ? (
          <div className="text-sm text-zinc-700">
            No contacts yet. Create one to get started.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {contacts.map((c) => {
              const stats = rows.find((r) => r.contact_id === c.id);
              const summary = stats
                ? `Yes ${stats.yes_count} • No ${stats.no_count} • Maybe ${stats.maybe_count} • Next ${stats.next_time_count} • NR ${stats.not_responded_count}`
                : "";
              return (
              <li key={c.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {c.first_name} {c.last_name}
                  </div>
                  <div className="truncate text-sm text-zinc-700">
                    {c.phone_e164}
                    {c.note ? ` • ${c.note}` : ""}
                  </div>
                  {summary ? (
                    <div className="mt-1 truncate text-xs text-zinc-600">{summary}</div>
                  ) : null}
                </div>
                <Link
                  className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                  href={`/contacts/${c.id}`}
                >
                  View
                </Link>
              </li>
            )})}
          </ul>
        )}
      </Card>
    </div>
  );
}

