import assert from "node:assert/strict";
import { test } from "node:test";
import { getSupabaseConfig } from "../../src/lib/supabase/config.ts";

const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
] as const;

function withEnv(
  values: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>>,
  run: () => void,
) {
  const saved = new Map<string, string | undefined>();
  for (const key of ENV_KEYS) {
    saved.set(key, process.env[key]);
    const next = values[key];
    if (next === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = next;
    }
  }
  try {
    run();
  } finally {
    for (const key of ENV_KEYS) {
      const value = saved.get(key);
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test("getSupabaseConfig returns null when values are missing", () => {
  withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined,
    },
    () => {
      assert.equal(getSupabaseConfig(), null);
    },
  );
});

test("getSupabaseConfig returns null when values are blank or partial", () => {
  withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "   ",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
    },
    () => assert.equal(getSupabaseConfig(), null),
  );
  withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    },
    () => assert.equal(getSupabaseConfig(), null),
  );
});

test("getSupabaseConfig returns null for an invalid URL", () => {
  withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "not-a-url",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
    },
    () => assert.equal(getSupabaseConfig(), null),
  );
});

test("getSupabaseConfig returns trimmed values for valid input", () => {
  withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "  https://example.supabase.co  ",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "  test-key  ",
    },
    () => {
      assert.deepEqual(getSupabaseConfig(), {
        url: "https://example.supabase.co",
        publishableKey: "test-key",
      });
    },
  );
});
