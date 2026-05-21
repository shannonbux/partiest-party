import Link from "next/link";
import { getDb } from "@/lib/db";
import { ButtonLink } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

type GroupRow = { id: string; name: string };

export default async function GroupsPage() {
  const groups = getDb()
    .prepare(`select id, name from groups order by lower(name) asc`)
    .all() as GroupRow[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="p-h1">Groups</h1>
          <p className="p-body-sm mt-1">
            {groups.length === 0
              ? "Save the usual suspects so one tap invites them all."
              : `${groups.length} ${groups.length === 1 ? "group" : "groups"}.`}
          </p>
        </div>
        <ButtonLink href="/groups/new" variant="primary">
          + New group
        </ButtonLink>
      </div>

      <div
        className="overflow-hidden rounded-[8px] border bg-[var(--paper-soft)]"
        style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-sm)" }}
      >
        {groups.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="p-body-sm">No groups yet.</p>
          </div>
        ) : (
          <ul>
            {groups.map((g, i) => (
              <li
                key={g.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
                style={{
                  borderTop: i === 0 ? undefined : "1px solid var(--line)",
                }}
              >
                <Link
                  href={`/groups/${g.id}`}
                  className="p-body min-w-0 flex-1 truncate font-semibold hover:underline"
                >
                  {g.name}
                </Link>
                <Link
                  href={`/groups/${g.id}`}
                  className="shrink-0 text-[14px] font-medium underline underline-offset-4"
                  style={{ color: "var(--ink)" }}
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
