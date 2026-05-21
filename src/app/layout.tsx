import type { Metadata } from "next";
import { Playfair_Display, Karla, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const karla = Karla({
  variable: "--font-karla",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Partiest",
  description: "Invites that don't get lost in a group chat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${karla.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(246,240,230,0.92)] backdrop-blur-md">
          <div
            className="mx-auto flex items-center justify-between gap-3 px-[var(--gutter)]"
            style={{ maxWidth: "var(--col-w)", height: "var(--header-h)" }}
          >
            <Link href="/" className="inline-flex items-center" aria-label="Partiest">
              <span
                className="text-2xl font-extrabold lowercase tracking-tight text-[var(--ink)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                partiest
              </span>
              <span
                className="ml-[2px] inline-block h-2 w-2 rounded-full"
                style={{ background: "var(--rust)" }}
                aria-hidden
              />
            </Link>
            <nav className="flex items-center gap-1 text-[14px]">
              <Link
                href="/events"
                className="rounded-[8px] px-3 py-2 font-medium text-[var(--fg-2)] hover:bg-[var(--cocoa-tint)] hover:text-[var(--ink)]"
              >
                Events
              </Link>
              <Link
                href="/contacts"
                className="rounded-[8px] px-3 py-2 font-medium text-[var(--fg-2)] hover:bg-[var(--cocoa-tint)] hover:text-[var(--ink)]"
              >
                Contacts
              </Link>
              <Link
                href="/groups"
                className="rounded-[8px] px-3 py-2 font-medium text-[var(--fg-2)] hover:bg-[var(--cocoa-tint)] hover:text-[var(--ink)]"
              >
                Groups
              </Link>
            </nav>
          </div>
        </header>
        <main className="p-page">{children}</main>
      </body>
    </html>
  );
}
