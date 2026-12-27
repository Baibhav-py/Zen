import assert from "node:assert/strict";
import { test } from "node:test";
import { refreshSupabaseSession } from "../../src/lib/supabase/session-refresh.ts";

const config = {
  url: "https://example.supabase.co",
  publishableKey: "test-key",
};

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

test("refreshSupabaseSession refreshes cookies and cache headers", async () => {
  const requestCookieMap = new Map<string, string>([
    ["sb-refresh-token", "old-value"],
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
              { name: "sb-refresh-token", value: "old-value" },
            ]);
            cookies.setAll(
              [
                {
                  name: "sb-refresh-token",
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
  assert.deepEqual(requestSets, [["sb-refresh-token", "new-value"]]);
  assert.deepEqual(responseCookies, [
    { name: "sb-refresh-token", value: "new-value", options: { path: "/" } },
  ]);
  assert.deepEqual(responseHeaders, [
    ["cache-control", "private, no-store"],
  ]);
  assert.ok(response);
});
