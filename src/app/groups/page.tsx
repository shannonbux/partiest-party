import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import Link from "next/link";
import { db, isSupabaseConfigured } from "@/lib/db";
import { isSchemaMissingError } from "@/lib/supabase-errors";
import { DatabaseSetupCard } from "@/components/DatabaseSetupCard";

type GroupRow = { id: string; name: string };

export default async function GroupsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex flex-col gap-6">
        <Card
          title="Setup required"
          description="Supabase env vars are missing, so the app can’t load groups yet."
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
    .from("groups")
    .select("id, name")
    .order("name", { ascending: true });
  if (error) {
    if (isSchemaMissingError(error.message)) return <DatabaseSetupCard />;
    throw new Error(error.message);
  }
  const groups = (data ?? []) as GroupRow[];

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Groups"
        description="Create groups of contacts."
        actions={<ButtonLink href="/groups/new">New group</ButtonLink>}
      >
        {groups.length === 0 ? (
          <div className="text-sm text-zinc-700">No groups yet.</div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {groups.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{g.name}</div>
                </div>
                <Link
                  className="shrink-0 text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-700"
                  href={`/groups/${g.id}`}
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

