import { getSupabaseConfig } from "@/lib/supabase/config";
import { isDemoLoginConfigured, isDemoLoginEnabled } from "./auth-rules";

export type DemoCredentials = {
  email: string;
  password: string;
};

// Code gate. Keep false until the dedicated demo user exists and its data
// isolation / RLS policies have been reviewed. Demo environment variables
// alone must never enable Demo Login.
export const DEMO_LOGIN_ACTIVATED = false;

// Server-only. The demo account has not been created yet.
export function getDemoCredentials(): DemoCredentials | null {
  const email = process.env.SUPABASE_DEMO_EMAIL?.trim();
  const password = process.env.SUPABASE_DEMO_PASSWORD;
  if (!email || !password || !isDemoLoginConfigured(email, password)) {
    return null;
  }
  return { email, password };
}

export function isDemoLoginAvailable(): boolean {
  return isDemoLoginEnabled({
    activated: DEMO_LOGIN_ACTIVATED,
    isConfigured: getSupabaseConfig() !== null,
    credentialsConfigured: getDemoCredentials() !== null,
  });
}
