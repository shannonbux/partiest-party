export function buildSmsHref(args: { toE164: string[]; body: string }): string {
  const to = args.toE164
    .map((n) => n.trim())
    .filter(Boolean)
    .join(",");

  // iOS: sms:+1555,+1666&body=... also works; Android variants differ.
  // Using ?&body= is a common cross-platform approach.
  const body = encodeURIComponent(args.body);
  return `sms:${to}?&body=${body}`;
}

