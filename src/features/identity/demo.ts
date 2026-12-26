import { isDemoLoginConfigured } from "./auth-rules";

export type DemoCredentials = {
  email: string;
  password: string;
};

// Server-only. The demo account has not been created yet.
export function getDemoCredentials(): DemoCredentials | null {
  const email = process.env.SUPABASE_DEMO_EMAIL?.trim();
  const password = process.env.SUPABASE_DEMO_PASSWORD;
  if (!email || !password || !isDemoLoginConfigured(email, password)) {
    return null;
  }
  return { email, password };
}
