import assert from "node:assert/strict";
import { test } from "node:test";
import { isDemoLoginEnabled } from "../../src/features/identity/auth-rules.ts";

test("demo login stays off when credentials and Supabase are set but activation is off", () => {
  assert.equal(
    isDemoLoginEnabled({
      activated: false,
      isConfigured: true,
      credentialsConfigured: true,
    }),
    false,
  );
});

test("demo login requires activation, Supabase configuration, and credentials", () => {
  assert.equal(
    isDemoLoginEnabled({
      activated: true,
      isConfigured: false,
      credentialsConfigured: true,
    }),
    false,
  );
  assert.equal(
    isDemoLoginEnabled({
      activated: true,
      isConfigured: true,
      credentialsConfigured: false,
    }),
    false,
  );
  assert.equal(
    isDemoLoginEnabled({
      activated: true,
      isConfigured: true,
      credentialsConfigured: true,
    }),
    true,
  );
});
