/** Supabase/PostgREST errors when tables/views were never created */
export function isSchemaMissingError(message: string | undefined): boolean {
  if (!message) return false;
  return (
    message.includes("Could not find the table") ||
    (message.includes("Could not find the") &&
      message.includes("in the schema cache"))
  );
}
