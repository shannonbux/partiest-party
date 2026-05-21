import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

export default function Home() {
  return (
    <div className="flex flex-col gap-10 py-6">
      <section>
        <h1 className="p-h1">Hey. Let&apos;s throw something.</h1>
        <p className="p-body mt-3 max-w-prose" style={{ color: "var(--fg-2)" }}>
          Invite people, track who&apos;s in, and not lose the thread in a
          group text.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/events" variant="primary">
            Plan an event →
          </ButtonLink>
          <ButtonLink href="/contacts">Manage contacts</ButtonLink>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            href: "/contacts",
            title: "Contacts",
            body: "Names, numbers, notes. The people you actually invite.",
          },
          {
            href: "/groups",
            title: "Groups",
            body: "Save the usual suspects so one tap invites them all.",
          },
          {
            href: "/events",
            title: "Events",
            body: "Plan it, send it, see who’s coming.",
          },
        ].map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="block rounded-[8px] border bg-[var(--paper-soft)] p-5 transition-colors duration-[180ms] hover:bg-[var(--paper-deep)]"
            style={{ borderColor: "var(--line)", boxShadow: "var(--shadow-sm)" }}
          >
            <div className="p-h4">{c.title}</div>
            <p className="p-body-sm mt-1">{c.body}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
