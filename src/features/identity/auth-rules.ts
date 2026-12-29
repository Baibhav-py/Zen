export const LOGIN_PATH = "/login";
export const DASHBOARD_HOME_PATH = "/home";

export const DEMO_LOGIN_PENDING_MESSAGE =
  "Demo login is not ready. The demo account has not been set up yet.";

export const DEMO_LOGIN_UNAVAILABLE_MESSAGE =
  "Demo login is not available right now. Try again later.";

export type AuthErrorLike = {
  code?: string | null;
  status?: number | null;
};

export function mapSignInError(error: AuthErrorLike | null): string | null {
  if (!error) {
    return null;
  }
  if (error.code === "email_not_confirmed") {
    return "Confirm your email address before signing in.";
  }
  if (error.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (error.code === "invalid_credentials" || error.status === 400) {
    return "Email or password is incorrect.";
  }
  return "Could not sign in right now. Try again.";
}

export function mapSignUpError(error: AuthErrorLike | null): string | null {
  if (!error) {
    return null;
  }
  if (error.code === "weak_password") {
    return "Choose a stronger password.";
  }
  if (error.code === "user_already_exists" || error.code === "email_exists") {
    return "An account with this email already exists. Log in instead.";
  }
  if (error.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  return "Could not create the account right now. Try again.";
}

export type SignUpOutcome = "error" | "signed-in" | "no-session";

export function getSignUpOutcome(result: {
  hasError: boolean;
  hasSession: boolean;
}): SignUpOutcome {
  if (result.hasError) {
    return "error";
  }
  return result.hasSession ? "signed-in" : "no-session";
}

export function getProtectedRedirect(isAuthenticated: boolean): string | null {
  return isAuthenticated ? null : LOGIN_PATH;
}

export function getGuestRedirect(isAuthenticated: boolean): string | null {
  return isAuthenticated ? DASHBOARD_HOME_PATH : null;
}

export function isDemoLoginConfigured(
  email: string | undefined,
  password: string | undefined,
): boolean {
  return Boolean(email?.trim() && password);
}

// Demo login stays off unless all three gates pass: explicit code activation,
// Supabase configuration, and the demo credentials themselves.
export function isDemoLoginEnabled(input: {
  activated: boolean;
  isConfigured: boolean;
  credentialsConfigured: boolean;
}): boolean {
  return (
    input.activated && input.isConfigured && input.credentialsConfigured
  );
}

type SignOutCapable = {
  auth: {
    signOut(options?: {
      scope?: "local" | "global" | "others";
    }): Promise<{ error: unknown }>;
  };
};

export async function signOutCurrentSession(
  supabase: SignOutCapable,
): Promise<boolean> {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return !error;
}
