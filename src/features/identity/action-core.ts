import {
  DASHBOARD_HOME_PATH,
  getSignUpOutcome,
  mapSignInError,
  mapSignUpError,
  type AuthErrorLike,
} from "./auth-rules.ts";
import type { AuthFormState } from "./form-state.ts";

export type AuthActionResult =
  | { kind: "error"; state: AuthFormState }
  | { kind: "success"; state: AuthFormState }
  | { kind: "redirect"; to: string };

export type SignInClient = {
  auth: {
    signInWithPassword(credentials: {
      email: string;
      password: string;
    }): Promise<{ error: AuthErrorLike | null }>;
  };
};

export async function performSignIn(
  supabase: SignInClient,
  credentials: { email: string; password: string },
): Promise<AuthActionResult> {
  const { error } = await supabase.auth.signInWithPassword(credentials);
  const message = mapSignInError(error);
  if (message) {
    return { kind: "error", state: { status: "error", message } };
  }
  return { kind: "redirect", to: DASHBOARD_HOME_PATH };
}

export type SignUpClient = {
  auth: {
    signUp(credentials: {
      email: string;
      password: string;
      options?: { emailRedirectTo?: string };
    }): Promise<{
      data: { session: unknown | null } | null;
      error: AuthErrorLike | null;
    }>;
  };
};

export const SIGNUP_NO_SESSION_MESSAGE =
  "Your account may have been created, but automatic sign-in is unavailable. Check that email confirmation is disabled in the Supabase settings, then log in.";

export async function performSignUp(
  supabase: SignUpClient,
  input: { email: string; password: string; emailRedirectTo?: string },
): Promise<AuthActionResult> {
  const credentials = input.emailRedirectTo
    ? {
        email: input.email,
        password: input.password,
        options: { emailRedirectTo: input.emailRedirectTo },
      }
    : { email: input.email, password: input.password };

  const { data, error } = await supabase.auth.signUp(credentials);
  const outcome = getSignUpOutcome({
    hasError: Boolean(error),
    hasSession: Boolean(data?.session),
  });

  if (outcome === "error") {
    return {
      kind: "error",
      state: {
        status: "error",
        message:
          mapSignUpError(error) ??
          "Could not create the account right now. Try again.",
      },
    };
  }

  if (outcome === "signed-in") {
    return { kind: "redirect", to: DASHBOARD_HOME_PATH };
  }

  return {
    kind: "error",
    state: { status: "error", message: SIGNUP_NO_SESSION_MESSAGE },
  };
}
