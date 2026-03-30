import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export { isSupabaseConfigured };

export function db() {
  return createSupabaseServerClient();
}

