import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canSubmitDemoLogin,
  canSubmitLogin,
  canSubmitSignUp,
  shouldShowConfirmationNotice,
  shouldShowServerError,
} from "../../src/features/identity/form-state.ts";

test("login is disabled when Supabase is not configured or pending", () => {
  assert.equal(canSubmitLogin({ isConfigured: false, isPending: false }), false);
  assert.equal(canSubmitLogin({ isConfigured: true, isPending: true }), false);
  assert.equal(canSubmitLogin({ isConfigured: true, isPending: false }), true);
});

test("signup is disabled when Supabase is not configured or pending", () => {
  assert.equal(canSubmitSignUp({ isConfigured: false, isPending: false }), false);
  assert.equal(canSubmitSignUp({ isConfigured: true, isPending: true }), false);
  assert.equal(canSubmitSignUp({ isConfigured: true, isPending: false }), true);
});

test("configuration errors are not shown when Supabase is not configured", () => {
  assert.equal(
    shouldShowServerError({
      isConfigured: false,
      status: "error",
      hasMessage: true,
    }),
    false,
  );
  assert.equal(
    shouldShowServerError({
      isConfigured: true,
      status: "error",
      hasMessage: true,
    }),
    true,
  );
  assert.equal(
    shouldShowServerError({
      isConfigured: true,
      status: "error",
      hasMessage: false,
    }),
    false,
  );
  assert.equal(
    shouldShowServerError({
      isConfigured: true,
      status: "success",
      hasMessage: true,
    }),
    false,
  );
});

test("confirmation notices are hidden while Supabase is not configured", () => {
  assert.equal(
    shouldShowConfirmationNotice({
      isConfigured: false,
      message: "Your confirmation link has expired.",
    }),
    false,
  );
  assert.equal(
    shouldShowConfirmationNotice({
      isConfigured: true,
      message: "Your confirmation link has expired.",
    }),
    true,
  );
  assert.equal(
    shouldShowConfirmationNotice({ isConfigured: true, message: null }),
    false,
  );
});

test("demo login needs configuration, activation, and no pending request", () => {
  assert.equal(
    canSubmitDemoLogin({
      isConfigured: false,
      demoConfigured: true,
      isDemoPending: false,
    }),
    false,
  );
  assert.equal(
    canSubmitDemoLogin({
      isConfigured: true,
      demoConfigured: false,
      isDemoPending: false,
    }),
    false,
  );
  assert.equal(
    canSubmitDemoLogin({
      isConfigured: true,
      demoConfigured: true,
      isDemoPending: true,
    }),
    false,
  );
  assert.equal(
    canSubmitDemoLogin({
      isConfigured: true,
      demoConfigured: true,
      isDemoPending: false,
    }),
    true,
  );
});
