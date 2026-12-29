export type SupabaseConfig = {
  url: string;
  publishableKey: string;
};

export const SUPABASE_CONFIG_ERROR =
  "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and restart the server.";

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  "Authentication is not set up yet. Add the Supabase settings to .env.local and restart the server.";

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey || !isValidUrl(url)) {
    return null;
  }
  return { url, publishableKey };
}
