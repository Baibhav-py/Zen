"use server";

import { redirect } from "next/navigation";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getDemoCredentials } from "./demo";
import {
  DASHBOARD_HOME_PATH,
  DEMO_LOGIN_PENDING_MESSAGE,
  DEMO_LOGIN_UNAVAILABLE_MESSAGE,
  getSignUpOutcome,
  LOGIN_PATH,
  mapSignInError,
  mapSignUpError,
  signOutCurrentSession,
} from "./auth-rules";
import type { AuthFormState } from "./form-state";
import { validateLoginInput, validateSignUpInput } from "./validation";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const validation = validateLoginInput({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
  });
  if (!validation.ok) {
    return { status: "error", fieldErrors: validation.fieldErrors };
  }

  if (!getSupabaseConfig()) {
    return { status: "error", message: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: validation.email,
    password: validation.password,
  });

  const message = mapSignInError(error);
  if (message) {
    return { status: "error", message };
  }

  redirect(DASHBOARD_HOME_PATH);
}

export async function signUpAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const validation = validateSignUpInput({
    email: readField(formData, "email"),
    password: readField(formData, "password"),
    confirmPassword: readField(formData, "confirmPassword"),
  });
  if (!validation.ok) {
    return { status: "error", fieldErrors: validation.fieldErrors };
  }

  if (!getSupabaseConfig()) {
    return { status: "error", message: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: validation.email,
    password: validation.password,
  });

  const outcome = getSignUpOutcome({
    hasError: Boolean(error),
    hasSession: Boolean(data.session),
  });

  if (outcome === "error") {
    return {
      status: "error",
      message: mapSignUpError(error) ?? "Could not create the account right now. Try again.",
    };
  }

  if (outcome === "signed-in") {
    redirect(DASHBOARD_HOME_PATH);
  }

  return {
    status: "success",
    message:
      "Account created. Check your email to confirm your account, then log in.",
  };
}

export async function demoSignInAction(): Promise<AuthFormState> {
  const credentials = getDemoCredentials();
  if (!credentials) {
    return { status: "error", message: DEMO_LOGIN_PENDING_MESSAGE };
  }

  if (!getSupabaseConfig()) {
    return { status: "error", message: SUPABASE_NOT_CONFIGURED_MESSAGE };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) {
    return { status: "error", message: DEMO_LOGIN_UNAVAILABLE_MESSAGE };
  }

  redirect(DASHBOARD_HOME_PATH);
}

export async function signOutAction(): Promise<void> {
  if (getSupabaseConfig()) {
    const supabase = await createClient();
    await signOutCurrentSession(supabase);
  }
  redirect(LOGIN_PATH);
}
