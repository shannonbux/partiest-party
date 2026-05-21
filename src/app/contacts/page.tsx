import { Card } from "@/components/ui/Card";
import { getDb } from "@/lib/db";
import { ContactsLayout } from "@/components/ContactsLayout";

export const dynamic = "force-dynamic";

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
  created_at: string;
};

export default async function ContactsPage() {
  const db = getDb();

  const rowsWithoutCreatedAt = db
    .prepare(
      `select contact_id, first_name, last_name, phone_e164, note,
              yes_count, no_count, maybe_count, next_time_count, not_responded_count
       from contact_rsvp_counts`
    )
    .all() as Array<Omit<ContactStatsRow, "created_at">>;

  const contactRows = db
    .prepare(`select id, created_at from contacts`)
    .all() as Array<{ id: string; created_at: string }>;
  const createdAtById = new Map(contactRows.map((c) => [c.id, c.created_at]));

  const rows: ContactStatsRow[] = rowsWithoutCreatedAt.map((r) => ({
    ...r,
    created_at: createdAtById.get(r.contact_id) ?? new Date(0).toISOString(),
  }));

  return (
    <Card title="Partiest" description="Contacts">
      <ContactsLayout rows={rows} />
    </Card>
  );
}
