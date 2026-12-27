import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";
import { refreshSupabaseSession } from "./session-refresh";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  await refreshSupabaseSession(
    {
      config: getSupabaseConfig(),
      requestCookies: {
        getAll: () => request.cookies.getAll(),
        set: (name, value) => request.cookies.set(name, value),
      },
      createResponse() {
        response = NextResponse.next({ request });
        return {
          setCookie: (name, value, options) =>
            response.cookies.set(name, value, options),
          setHeader: (key, value) => response.headers.set(key, value),
        };
      },
    },
    (config, cookies) =>
      createServerClient(config.url, config.publishableKey, { cookies }),
  );

  return response;
}
