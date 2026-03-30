import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col gap-8 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-10">
        <h1 className="text-3xl font-semibold tracking-tight">
          Contacts, groups, events, and SMS templates
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-700">
          Build an invite list, track RSVPs, and send a personalized message from
          your phone using a prefilled Messages draft.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/contacts"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Manage contacts
          </Link>
          <Link
            href="/events"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Create an event
          </Link>
          <Link
            href="/groups"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            Create groups
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="text-sm font-medium">Contacts</div>
          <div className="mt-1 text-sm text-zinc-700">
            Name, phone, notes, and RSVP history.
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="text-sm font-medium">Groups</div>
          <div className="mt-1 text-sm text-zinc-700">
            Save sets of contacts for quick invites.
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="text-sm font-medium">Events + RSVP</div>
          <div className="mt-1 text-sm text-zinc-700">
            Invite contacts/groups, then mark RSVP status manually.
          </div>
        </div>
      </div>
    </div>
  );
}
