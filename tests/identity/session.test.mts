import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchSessionUser } from "../../src/features/identity/session-core.ts";

test("fetchSessionUser returns the verified user", async () => {
  let calls = 0;
  const user = await fetchSessionUser({
    auth: {
      async getUser() {
        calls += 1;
        return {
          data: { user: { id: "user-1", email: "student@example.com" } },
          error: null,
        };
      },
    },
  });
  assert.equal(calls, 1);
  assert.deepEqual(user, { id: "user-1", email: "student@example.com" });
});

test("fetchSessionUser returns null when getUser reports an error", async () => {
  const user = await fetchSessionUser({
    auth: {
      async getUser() {
        return {
          data: { user: null },
          error: { message: "invalid token" },
        };
      },
    },
  });
  assert.equal(user, null);
});

test("fetchSessionUser returns null when no user is returned", async () => {
  const user = await fetchSessionUser({
    auth: {
      async getUser() {
        return { data: { user: null }, error: null };
      },
    },
  });
  assert.equal(user, null);
});

test("fetchSessionUser returns null when getUser throws", async () => {
  const user = await fetchSessionUser({
    auth: {
      async getUser() {
        throw new Error("network");
      },
    },
  });
  assert.equal(user, null);
});
