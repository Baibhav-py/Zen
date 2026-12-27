import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { fetchSessionUser } from "./session-core";

// Verify the user with Supabase Auth. Returns null when signed out or not configured.
export async function getSessionUser() {
  if (!getSupabaseConfig()) {
    return null;
  }
  const supabase = await createClient();
  return fetchSessionUser(supabase);
}
