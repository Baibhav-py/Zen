import type { CookieOptions, SetAllCookies } from "@supabase/ssr";
import type { SupabaseConfig } from "./config.ts";

export type RequestCookieStore = {
  getAll(): { name: string; value: string }[];
  set(name: string, value: string): void;
};

export type RefreshResponse = {
  setCookie(name: string, value: string, options: CookieOptions): void;
  setHeader(key: string, value: string): void;
};

export type SessionClientCookies = {
  getAll(): { name: string; value: string }[];
  setAll: SetAllCookies;
};

export type SessionAuthClient = {
  auth: {
    getUser(): Promise<unknown>;
  };
};

// Framework-free Supabase session refresh used by the Next.js proxy.
export async function refreshSupabaseSession(
  context: {
    config: SupabaseConfig | null;
    requestCookies: RequestCookieStore;
    createResponse(): RefreshResponse;
  },
  createAuthClient: (
    config: SupabaseConfig,
    cookies: SessionClientCookies,
  ) => SessionAuthClient,
): Promise<RefreshResponse> {
  let response = context.createResponse();
  if (!context.config) {
    return response;
  }

  const supabase = createAuthClient(context.config, {
    getAll: () => context.requestCookies.getAll(),
    setAll(cookiesToSet, headers) {
      cookiesToSet.forEach(({ name, value }) =>
        context.requestCookies.set(name, value),
      );
      response = context.createResponse();
      cookiesToSet.forEach(({ name, value, options }) =>
        response.setCookie(name, value, options),
      );
      Object.entries(headers ?? {}).forEach(([key, value]) =>
        response.setHeader(key, value),
      );
    },
  });

  // Refresh the auth token. Route layouts verify the user with getUser().
  await supabase.auth.getUser();

  return response;
}
