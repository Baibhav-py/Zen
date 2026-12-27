import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasAuthSessionCookie,
  refreshSupabaseSession,
  shouldSkipSessionRefresh,
} from "../../src/lib/supabase/session-refresh.ts";

const config = {
  url: "https://example.supabase.co",
  publishableKey: "test-key",
};

test("shouldSkipSessionRefresh skips only the auth callback path", () => {
  assert.equal(shouldSkipSessionRefresh("/auth/callback"), true);
  assert.equal(shouldSkipSessionRefresh("/home"), false);
  assert.equal(shouldSkipSessionRefresh("/login"), false);
  assert.equal(shouldSkipSessionRefresh("/auth/callback/extra"), false);
});

test("hasAuthSessionCookie detects session cookies and ignores verifier cookies", () => {
  assert.equal(hasAuthSessionCookie([]), false);
  assert.equal(
    hasAuthSessionCookie([
      { name: "sb-example-auth-token-code-verifier", value: "mock-verifier" },
    ]),
    false,
  );
  assert.equal(
    hasAuthSessionCookie([
      {
        name: "sb-example-auth-token-flow-flowid123-code-verifier",
        value: "mock-verifier",
      },
    ]),
    false,
  );
  assert.equal(
    hasAuthSessionCookie([
      { name: "sb-example-auth-token", value: "mock-session" },
    ]),
    true,
  );
  assert.equal(
    hasAuthSessionCookie([
      { name: "sb-example-auth-token.0", value: "mock-session-chunk" },
    ]),
    true,
  );
  assert.equal(
    hasAuthSessionCookie([{ name: "sb-example-auth-token", value: "" }]),
    false,
  );
});

test("refreshSupabaseSession skips auth when Supabase is not configured", async () => {
  let createResponseCalls = 0;
  let createAuthClientCalls = 0;
  const response = await refreshSupabaseSession(
    {
      config: null,
      requestCookies: { getAll: () => [], set: () => undefined },
      createResponse() {
        createResponseCalls += 1;
        return {
          setCookie: () => undefined,
          setHeader: () => undefined,
        };
      },
    },
    () => {
      createAuthClientCalls += 1;
      return { auth: { getUser: async () => undefined } };
    },
  );
  assert.equal(createResponseCalls, 1);
  assert.equal(createAuthClientCalls, 0);
  assert.ok(response);
});

test("refreshSupabaseSession leaves pending PKCE verifier cookies untouched", async () => {
  const requestCookieMap = new Map<string, string>([
    [
      "sb-example-auth-token-flow-flowid123-code-verifier",
      "mock-slot-verifier",
    ],
    ["sb-example-auth-token-flows-code-verifier", "mock-index"],
    ["sb-example-auth-token-code-verifier", "mock-legacy-verifier"],
  ]);
  let createAuthClientCalls = 0;

  await refreshSupabaseSession(
    {
      config,
      requestCookies: {
        getAll: () =>
          Array.from(requestCookieMap, ([name, value]) => ({ name, value })),
        set: () => undefined,
      },
      createResponse() {
        return {
          setCookie: () => undefined,
          setHeader: () => undefined,
        };
      },
    },
    (_received, cookies) => {
      createAuthClientCalls += 1;
      return {
        auth: {
          async getUser() {
            // This is what auth-js does when getUser() runs without a session.
            cookies.setAll(
              [
                {
                  name: "sb-example-auth-token-code-verifier",
                  value: "",
                  options: { path: "/", maxAge: 0 },
                },
                {
                  name: "sb-example-auth-token-flow-flowid123-code-verifier",
                  value: "",
                  options: { path: "/", maxAge: 0 },
                },
              ],
              {},
            );
            return { data: { user: null }, error: { name: "AuthSessionMissingError" } };
          },
        },
      };
    },
  );

  assert.equal(createAuthClientCalls, 0);
  assert.deepEqual(
    Object.fromEntries([...requestCookieMap].sort(([a], [b]) => a.localeCompare(b))),
    {
      "sb-example-auth-token-code-verifier": "mock-legacy-verifier",
      "sb-example-auth-token-flow-flowid123-code-verifier": "mock-slot-verifier",
      "sb-example-auth-token-flows-code-verifier": "mock-index",
    },
  );
});

test("refreshSupabaseSession refreshes cookies and cache headers", async () => {
  const requestCookieMap = new Map<string, string>([
    ["sb-example-auth-token", "old-value"],
  ]);
  const requestSets: Array<[string, string]> = [];
  const responseCookies: Array<{
    name: string;
    value: string;
    options: unknown;
  }> = [];
  const responseHeaders: Array<[string, string]> = [];
  let getUserCalls = 0;
  let createResponseCalls = 0;
  let receivedConfig: unknown = null;
  let cookieAdapter: {
    getAll: () => { name: string; value: string }[];
    setAll: (
      cookies: Array<{
        name: string;
        value: string;
        options: Record<string, unknown>;
      }>,
      headers: Record<string, string>,
    ) => void;
  } | null = null;

  const response = await refreshSupabaseSession(
    {
      config,
      requestCookies: {
        getAll: () =>
          Array.from(requestCookieMap, ([name, value]) => ({ name, value })),
        set(name, value) {
          requestSets.push([name, value]);
          requestCookieMap.set(name, value);
        },
      },
      createResponse() {
        createResponseCalls += 1;
        return {
          setCookie(name, value, options) {
            responseCookies.push({ name, value, options });
          },
          setHeader(key, value) {
            responseHeaders.push([key, value]);
          },
        };
      },
    },
    (received, cookies) => {
      receivedConfig = received;
      cookieAdapter = cookies as typeof cookieAdapter;
      return {
        auth: {
          async getUser() {
            getUserCalls += 1;
            assert.deepEqual(cookies.getAll(), [
              { name: "sb-example-auth-token", value: "old-value" },
            ]);
            cookies.setAll(
              [
                {
                  name: "sb-example-auth-token",
                  value: "new-value",
                  options: { path: "/" },
                },
              ],
              { "cache-control": "private, no-store" },
            );
            return { data: { user: null }, error: null };
          },
        },
      };
    },
  );

  assert.equal(getUserCalls, 1);
  assert.deepEqual(receivedConfig, config);
  assert.ok(cookieAdapter);
  assert.equal(createResponseCalls, 2);
  assert.deepEqual(requestSets, [["sb-example-auth-token", "new-value"]]);
  assert.deepEqual(responseCookies, [
    { name: "sb-example-auth-token", value: "new-value", options: { path: "/" } },
  ]);
  assert.deepEqual(responseHeaders, [
    ["cache-control", "private, no-store"],
  ]);
  assert.ok(response);
});
