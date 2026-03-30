import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Contacts & Events",
  description: "Contacts, groups, events, and SMS templates",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-950">
        <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              Contacts & Events
            </Link>
            <nav className="flex items-center gap-3 text-sm text-zinc-700">
              <Link className="hover:text-zinc-950" href="/contacts">
                Contacts
              </Link>
              <Link className="hover:text-zinc-950" href="/groups">
                Groups
              </Link>
              <Link className="hover:text-zinc-950" href="/events">
                Events
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto w-full max-w-5xl px-4 py-4 text-xs text-zinc-600">
            Demo app. No auth enabled; keep private.
          </div>
        </footer>
      </body>
    </html>
  );
}
