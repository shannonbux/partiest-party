import { Card } from "@/components/ui/Card";

export function DatabaseSetupCard() {
  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Database tables not created yet"
        description="Your Supabase project is connected, but the app’s tables don’t exist in the database."
      >
        <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-700">
          <li>
            Open the Supabase dashboard → <strong>SQL Editor</strong>.
          </li>
          <li>
            Paste the full contents of the file{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">
              supabase/schema.sql
            </code>{" "}
            from this project.
          </li>
          <li>
            Click <strong>Run</strong>. You should see success (no errors about missing relations).
          </li>
          <li>
            Refresh this page.
          </li>
        </ol>
        <p className="mt-4 text-xs text-zinc-600">
          If you ran an older version of the script and it failed partway, run the updated{" "}
          <code className="rounded bg-zinc-100 px-1">schema.sql</code> again—the file uses{" "}
          <code className="rounded bg-zinc-100 px-1">IF NOT EXISTS</code> where possible.
        </p>
      </Card>
    </div>
  );
}
