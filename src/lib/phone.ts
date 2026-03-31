import { parsePhoneNumberFromString } from "libphonenumber-js";

export function normalizePhoneToE164(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Default to US if country not specified; good enough for demo.
  const phone = parsePhoneNumberFromString(trimmed, "US");
  if (!phone) return null;
  if (!phone.isValid()) return null;
  return phone.number;
}

