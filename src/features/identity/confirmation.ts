import { DASHBOARD_HOME_PATH, LOGIN_PATH } from "./auth-rules.ts";

export const AUTH_CALLBACK_PATH = "/auth/callback";
export const CONFIRMATION_QUERY_PARAM = "confirmation";

export type ConfirmationNotice = "expired" | "invalid" | "failed";

const CONFIRMATION_MESSAGES: Record<ConfirmationNotice, string> = {
  expired:
    "Your confirmation link has expired. Sign up again, or log in if your email is already confirmed.",
  invalid:
    "Your confirmation link is invalid or has already been used. Log in if your email is already confirmed, or sign up again.",
  failed: "Could not confirm your email right now. Try again.",
};

export function getConfirmationNotice(
  value: string | string[] | null | undefined,
): ConfirmationNotice | null {
  const key = Array.isArray(value) ? value[0] : value;
  if (key === "expired" || key === "invalid" || key === "failed") {
    return key;
  }
  return null;
}

export function getConfirmationMessage(
  value: string | string[] | null | undefined,
): string | null {
  const notice = getConfirmationNotice(value);
  return notice ? CONFIRMATION_MESSAGES[notice] : null;
}

export function getLoginNoticePath(notice: ConfirmationNotice | null): string {
  return notice
    ? `${LOGIN_PATH}?${CONFIRMATION_QUERY_PARAM}=${notice}`
    : LOGIN_PATH;
}

export function getCallbackPrecheckNotice(params: {
  code: string | null;
  error: string | null;
  errorCode: string | null;
}): ConfirmationNotice | null {
  if (params.errorCode === "otp_expired") {
    return "expired";
  }
  if (params.error || params.errorCode) {
    return "invalid";
  }
  if (!params.code) {
    return "invalid";
  }
  return null;
}

export type ConfirmationExchangeClient = {
  auth: {
    exchangeCodeForSession(code: string): Promise<{
      data: { session: unknown | null } | null;
      error: unknown;
    }>;
  };
};

export type ConfirmationExchangeResult =
  | { ok: true; redirectTo: string }
  | { ok: false; notice: ConfirmationNotice };

export async function exchangeConfirmationCode(
  supabase: ConfirmationExchangeClient,
  code: string | null,
): Promise<ConfirmationExchangeResult> {
  if (!code) {
    return { ok: false, notice: "invalid" };
  }
  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data?.session) {
      return { ok: false, notice: "invalid" };
    }
    return { ok: true, redirectTo: DASHBOARD_HOME_PATH };
  } catch {
    return { ok: false, notice: "failed" };
  }
}

export type ConfirmationCallbackResult = {
  redirectTo: string;
  confirmed: boolean;
};

export async function runConfirmationCallback(input: {
  code: string | null;
  error: string | null;
  errorCode: string | null;
  isConfigured: boolean;
  exchange: (code: string | null) => Promise<ConfirmationExchangeResult>;
}): Promise<ConfirmationCallbackResult> {
  const precheckNotice = getCallbackPrecheckNotice({
    code: input.code,
    error: input.error,
    errorCode: input.errorCode,
  });
  if (precheckNotice) {
    return {
      redirectTo: getLoginNoticePath(precheckNotice),
      confirmed: false,
    };
  }

  if (!input.isConfigured) {
    return { redirectTo: LOGIN_PATH, confirmed: false };
  }

  const result = await input.exchange(input.code);
  if (!result.ok) {
    return {
      redirectTo: getLoginNoticePath(result.notice),
      confirmed: false,
    };
  }

  return { redirectTo: result.redirectTo, confirmed: true };
}

export type HeaderReader = {
  get(name: string): string | null;
};

// Build an absolute callback URL from request headers. Supabase redirect
// allowlists still restrict which origins can receive confirmation links.
export function buildEmailRedirectTo(
  requestHeaders: HeaderReader,
): string | undefined {
  const origin = requestHeaders.get("origin");
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const candidates = [origin, host ? `${protocol}://${host}` : null];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    try {
      const url = new URL(candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        continue;
      }
      url.pathname = AUTH_CALLBACK_PATH;
      url.search = "";
      url.hash = "";
      return url.toString();
    } catch {
      // Try the next candidate.
    }
  }

  return undefined;
}
