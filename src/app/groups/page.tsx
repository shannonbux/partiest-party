import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import Link from "next/link";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

type GroupRow = { id: string; name: string };

export default async function GroupsPage() {
  const groups = getDb()
    .prepare(`select id, name from groups order by lower(name) asc`)
    .all() as GroupRow[];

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
