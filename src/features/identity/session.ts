import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

// Verify the user with Supabase Auth. Returns null when signed out or not configured.
export async function getSessionUser() {
  if (!getSupabaseConfig()) {
    return null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    return null;
  }
  return data.user;
}
