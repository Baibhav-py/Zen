"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { performSignIn, performSignUp, type AuthActionResult } from "./action-core";
import { getDemoCredentials, isDemoLoginAvailable } from "./demo";
import {
  DASHBOARD_HOME_PATH,
  DEMO_LOGIN_PENDING_MESSAGE,
  DEMO_LOGIN_UNAVAILABLE_MESSAGE,
  LOGIN_PATH,
  signOutCurrentSession,
} from "./auth-rules";
import { buildEmailRedirectTo } from "./confirmation";
import type { AuthFormState } from "./form-state";
import { validateLoginInput, validateSignUpInput } from "./validation";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function applyAuthResult(result: AuthActionResult): AuthFormState {
  if (result.kind === "redirect") {
    redirect(result.to);
  }
  return result.state;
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
  const result = await performSignIn(supabase, {
    email: validation.email,
    password: validation.password,
  });
  return applyAuthResult(result);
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

  const requestHeaders = await headers();
  const emailRedirectTo = buildEmailRedirectTo(requestHeaders);
  const supabase = await createClient();
  const result = await performSignUp(supabase, {
    email: validation.email,
    password: validation.password,
    emailRedirectTo,
  });
  return applyAuthResult(result);
}

export async function demoSignInAction(): Promise<AuthFormState> {
  if (!isDemoLoginAvailable()) {
    return {
      status: "error",
      message: getSupabaseConfig()
        ? DEMO_LOGIN_PENDING_MESSAGE
        : SUPABASE_NOT_CONFIGURED_MESSAGE,
    };
  }

  const credentials = getDemoCredentials();
  if (!credentials) {
    return { status: "error", message: DEMO_LOGIN_PENDING_MESSAGE };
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
