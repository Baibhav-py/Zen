import assert from "node:assert/strict";
import { test } from "node:test";
import {
  performSignIn,
  performSignUp,
  SIGNUP_NO_SESSION_MESSAGE,
} from "../../src/features/identity/action-core.ts";

function fakeSignInClient(
  result: { error: { code?: string | null; status?: number | null } | null },
  calls: Array<{ email: string; password: string }>,
) {
  return {
    auth: {
      async signInWithPassword(credentials: { email: string; password: string }) {
        calls.push(credentials);
        return result;
      },
    },
  };
}

test("performSignIn redirects to /home on success", async () => {
  const calls: Array<{ email: string; password: string }> = [];
  const result = await performSignIn(
    fakeSignInClient({ error: null }, calls),
    { email: "student@example.com", password: "test-password" },
  );
  assert.deepEqual(result, { kind: "redirect", to: "/home" });
  assert.deepEqual(calls, [
    { email: "student@example.com", password: "test-password" },
  ]);
});

test("performSignIn maps invalid credentials to a safe error state", async () => {
  const calls: Array<{ email: string; password: string }> = [];
  const result = await performSignIn(
    fakeSignInClient(
      { error: { code: "invalid_credentials", status: 400 } },
      calls,
    ),
    { email: "student@example.com", password: "wrong-password" },
  );
  assert.deepEqual(result, {
    kind: "error",
    state: { status: "error", message: "Email or password is incorrect." },
  });
});

test("performSignIn maps unconfirmed email to a confirmation message", async () => {
  const result = await performSignIn(
    fakeSignInClient(
      { error: { code: "email_not_confirmed", status: 400 } },
      [],
    ),
    { email: "student@example.com", password: "test-password" },
  );
  assert.deepEqual(result, {
    kind: "error",
    state: {
      status: "error",
      message: "Confirm your email address before signing in.",
    },
  });
});

function fakeSignUpClient(
  result: {
    data: { session: unknown | null } | null;
    error: { code?: string | null; status?: number | null } | null;
  },
  calls: Array<{
    email: string;
    password: string;
    options?: { emailRedirectTo?: string };
  }>,
) {
  return {
    auth: {
      async signUp(credentials: {
        email: string;
        password: string;
        options?: { emailRedirectTo?: string };
      }) {
        calls.push(credentials);
        return result;
      },
    },
  };
}

test("performSignUp sends emailRedirectTo and reports an error when no session is returned", async () => {
  const calls: Array<{
    email: string;
    password: string;
    options?: { emailRedirectTo?: string };
  }> = [];
  const result = await performSignUp(
    fakeSignUpClient({ data: { session: null }, error: null }, calls),
    {
      email: "student@example.com",
      password: "test-password",
      emailRedirectTo: "http://localhost:3000/auth/callback",
    },
  );
  assert.deepEqual(calls, [
    {
      email: "student@example.com",
      password: "test-password",
      options: { emailRedirectTo: "http://localhost:3000/auth/callback" },
    },
  ]);
  assert.deepEqual(result, {
    kind: "error",
    state: { status: "error", message: SIGNUP_NO_SESSION_MESSAGE },
  });
  assert.doesNotMatch(SIGNUP_NO_SESSION_MESSAGE, /check your email/i);
  assert.match(SIGNUP_NO_SESSION_MESSAGE, /automatic sign-in is unavailable/i);
  assert.match(SIGNUP_NO_SESSION_MESSAGE, /Supabase settings/i);
});

test("performSignUp redirects to /home when Supabase returns a session", async () => {
  const calls: Array<{
    email: string;
    password: string;
    options?: { emailRedirectTo?: string };
  }> = [];
  const result = await performSignUp(
    fakeSignUpClient({ data: { session: { access_token: "mock" } }, error: null }, calls),
    {
      email: "student@example.com",
      password: "test-password",
      emailRedirectTo: "http://localhost:3000/auth/callback",
    },
  );
  assert.deepEqual(result, { kind: "redirect", to: "/home" });
  assert.deepEqual(calls, [
    {
      email: "student@example.com",
      password: "test-password",
      options: { emailRedirectTo: "http://localhost:3000/auth/callback" },
    },
  ]);
});

test("performSignUp keeps duplicate-email errors safe", async () => {
  const result = await performSignUp(
    fakeSignUpClient(
      { data: null, error: { code: "user_already_exists", status: 422 } },
      [],
    ),
    { email: "student@example.com", password: "test-password" },
  );
  assert.deepEqual(result, {
    kind: "error",
    state: {
      status: "error",
      message: "An account with this email already exists. Log in instead.",
    },
  });
});

test("performSignUp maps provider errors without exposing details", async () => {
  const result = await performSignUp(
    fakeSignUpClient(
      { data: null, error: { code: "weak_password", status: 422 } },
      [],
    ),
    { email: "student@example.com", password: "short" },
  );
  assert.deepEqual(result, {
    kind: "error",
    state: { status: "error", message: "Choose a stronger password." },
  });
});

test("performSignUp returns a generic error for unknown provider failures", async () => {
  const result = await performSignUp(
    fakeSignUpClient(
      { data: null, error: { code: "unexpected_failure", status: 500 } },
      [],
    ),
    { email: "student@example.com", password: "test-password" },
  );
  assert.deepEqual(result, {
    kind: "error",
    state: {
      status: "error",
      message: "Could not create the account right now. Try again.",
    },
  });
});
