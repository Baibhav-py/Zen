import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import {
  exchangeConfirmationCode,
  runConfirmationCallback,
} from "@/features/identity/confirmation";

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url));
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const result = await runConfirmationCallback({
    code: searchParams.get("code"),
    error: searchParams.get("error"),
    errorCode: searchParams.get("error_code"),
    isConfigured: getSupabaseConfig() !== null,
    exchange: async (code) => {
      const supabase = await createClient();
      return exchangeConfirmationCode(supabase, code);
    },
  });

  return redirectTo(request, result.redirectTo);
}
