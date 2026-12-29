import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DASHBOARD_HOME_PATH,
  DEMO_LOGIN_PENDING_MESSAGE,
  DEMO_LOGIN_UNAVAILABLE_MESSAGE,
  getGuestRedirect,
  getProtectedRedirect,
  getSignUpOutcome,
  isDemoLoginConfigured,
  LOGIN_PATH,
  mapSignInError,
  mapSignUpError,
  signOutCurrentSession,
} from "../../src/features/identity/auth-rules.ts";

test("mapSignInError returns null when there is no error", () => {
  assert.equal(mapSignInError(null), null);
});

test("mapSignInError maps invalid credentials to a safe message", () => {
  assert.equal(
    mapSignInError({ code: "invalid_credentials", status: 400 }),
    "Email or password is incorrect.",
  );
  assert.equal(mapSignInError({ status: 400 }), "Email or password is incorrect.");
});

test("mapSignInError asks for email confirmation when required", () => {
  assert.equal(
    mapSignInError({ code: "email_not_confirmed", status: 400 }),
    "Confirm your email address before signing in.",
  );
});

test("mapSignInError maps rate limits to a safe message", () => {
  assert.equal(
    mapSignInError({ status: 429 }),
    "Too many attempts. Wait a moment and try again.",
  );
});

test("mapSignInError hides unknown provider errors", () => {
  assert.equal(
    mapSignInError({ code: "unexpected_failure", status: 500 }),
    "Could not sign in right now. Try again.",
  );
});

test("mapSignUpError hides provider details", () => {
  assert.equal(mapSignUpError(null), null);
  assert.equal(mapSignUpError({ code: "weak_password" }), "Choose a stronger password.");
  assert.equal(
    mapSignUpError({ code: "unexpected_failure", status: 500 }),
    "Could not create the account right now. Try again.",
  );
});

test("mapSignUpError reports duplicate emails safely", () => {
  assert.equal(
    mapSignUpError({ code: "user_already_exists", status: 422 }),
    "An account with this email already exists. Log in instead.",
  );
  assert.equal(
    mapSignUpError({ code: "email_exists", status: 422 }),
    "An account with this email already exists. Log in instead.",
  );
});

test("getSignUpOutcome handles error, signed-in, and no-session cases", () => {
  assert.equal(getSignUpOutcome({ hasError: true, hasSession: false }), "error");
  assert.equal(getSignUpOutcome({ hasError: true, hasSession: true }), "error");
  assert.equal(
    getSignUpOutcome({ hasError: false, hasSession: true }),
    "signed-in",
  );
  assert.equal(
    getSignUpOutcome({ hasError: false, hasSession: false }),
    "no-session",
  );
});

test("dashboard routes redirect only unauthenticated users", () => {
  assert.equal(getProtectedRedirect(false), LOGIN_PATH);
  assert.equal(getProtectedRedirect(true), null);
});

test("login and signup routes redirect only authenticated users", () => {
  assert.equal(getGuestRedirect(false), null);
  assert.equal(getGuestRedirect(true), DASHBOARD_HOME_PATH);
});

test("authenticated and unauthenticated redirect targets do not loop", () => {
  assert.equal(getProtectedRedirect(false), LOGIN_PATH);
  assert.equal(getGuestRedirect(false), null);
  assert.equal(getProtectedRedirect(true), null);
  assert.equal(getGuestRedirect(true), DASHBOARD_HOME_PATH);
});

test("demo login stays disabled until both demo values exist", () => {
  assert.equal(isDemoLoginConfigured(undefined, undefined), false);
  assert.equal(isDemoLoginConfigured("", ""), false);
  assert.equal(isDemoLoginConfigured("   ", "secret"), false);
  assert.equal(isDemoLoginConfigured("demo@example.com", ""), false);
  assert.equal(isDemoLoginConfigured("demo@example.com", "secret"), true);
});

test("demo login messages do not pretend the feature works", () => {
  assert.match(DEMO_LOGIN_PENDING_MESSAGE, /not.*set up/i);
  assert.match(DEMO_LOGIN_UNAVAILABLE_MESSAGE, /not available/i);
});

test("logout revokes only the current session", async () => {
  const scopes: Array<string | undefined> = [];
  const result = await signOutCurrentSession({
    auth: {
      async signOut(options) {
        scopes.push(options?.scope);
        return { error: null };
      },
    },
  });
  assert.equal(result, true);
  assert.deepEqual(scopes, ["local"]);
});

test("logout reports a failed sign-out", async () => {
  const result = await signOutCurrentSession({
    auth: {
      async signOut() {
        return { error: new Error("network") };
      },
    },
  });
  assert.equal(result, false);
});
