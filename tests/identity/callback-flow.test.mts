import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createServerClient } from "@supabase/ssr";
import {
  exchangeConfirmationCode,
  runConfirmationCallback,
} from "../../src/features/identity/confirmation.ts";
import {
  hasAuthSessionCookie,
  refreshSupabaseSession,
  shouldSkipSessionRefresh,
} from "../../src/lib/supabase/session-refresh.ts";

const config = {
  url: "https://example.supabase.co",
  publishableKey: "test-publishable-key",
};

const mockUser = {
  id: "user-1",
  aud: "authenticated",
  role: "authenticated",
  email: "student@example.com",
  email_confirmed_at: "2026-12-27T00:00:00Z",
  confirmed_at: "2026-12-27T00:00:00Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  identities: [],
  created_at: "2026-12-27T00:00:00Z",
  updated_at: "2026-12-27T00:00:00Z",
};

function futureJwt(): string {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: "user-1",
      aud: "authenticated",
      role: "authenticated",
      email: "student@example.com",
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString("base64url");
  return `${header}.${payload}.mock-signature`;
}

class CookieJar {
  private cookies = new Map<string, { name: string; value: string }>();

  cookieMethods = {
    getAll: () => this.getAll(),
    setAll: (
      cookiesToSet: Array<{
        name: string;
        value: string;
        options?: Record<string, unknown>;
      }>,
    ) => {
      for (const { name, value, options } of cookiesToSet) {
        if (!value || options?.maxAge === 0) {
          this.cookies.delete(name);
        } else {
          this.cookies.set(name, { name, value });
        }
      }
    },
  };

  getAll(): { name: string; value: string }[] {
    return Array.from(this.cookies.values());
  }

  has(name: string): boolean {
    return this.cookies.has(name);
  }

  requestCookies() {
    return {
      getAll: () => this.getAll(),
      set: (name: string, value: string) => {
        if (value) {
          this.cookies.set(name, { name, value });
        } else {
          this.cookies.delete(name);
        }
      },
    };
  }
}

type MockFetchOptions = {
  challenge?: string;
  redirectTo?: string;
  authCode?: string;
  verifierMatches?: boolean;
  tokenError?: boolean;
  tokenCalls?: number;
  signupSession?: boolean;
};

function installMockFetch(options: MockFetchOptions = {}) {
  const state: MockFetchOptions = { ...options };
  const fetchImpl = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const headers = { "content-type": "application/json" };

    if (url.pathname === "/auth/v1/signup") {
      state.challenge = body.code_challenge;
      state.redirectTo = url.searchParams.get("redirect_to") ?? undefined;
      if (state.signupSession) {
        return new Response(
          JSON.stringify({
            access_token: futureJwt(),
            token_type: "bearer",
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            refresh_token: "mock-refresh-token",
            user: mockUser,
          }),
          { status: 200, headers },
        );
      }
      return new Response(JSON.stringify(mockUser), { status: 200, headers });
    }

    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
      state.tokenCalls = (state.tokenCalls ?? 0) + 1;
      state.authCode = body.auth_code;
      state.verifierMatches =
        typeof body.code_verifier === "string" &&
        typeof state.challenge === "string" &&
        createHash("sha256").update(body.code_verifier).digest("base64url") ===
          state.challenge;
      if (!state.verifierMatches || state.tokenError) {
        return new Response(
          JSON.stringify({ code: "invalid_grant", msg: "invalid flow state" }),
          { status: 400, headers },
        );
      }
      return new Response(
        JSON.stringify({
          access_token: futureJwt(),
          token_type: "bearer",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          refresh_token: "mock-refresh-token",
          user: mockUser,
        }),
        { status: 200, headers },
      );
    }

    if (url.pathname === "/auth/v1/user") {
      return new Response(JSON.stringify(mockUser), { status: 200, headers });
    }

    throw new Error(`Unexpected mock request: ${url.pathname}`);
  };
  return { fetchImpl, state };
}

test("PKCE signup stores the verifier, proxy leaves it intact, and callback persists a session", async () => {
  const jar = new CookieJar();
  const { fetchImpl, state } = installMockFetch();

  // 1. Signup through the real SSR server client.
  const signupClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const signUpResult = await signupClient.auth.signUp({
    email: "student@example.com",
    password: "test-password",
    options: { emailRedirectTo: "http://localhost:3100/auth/callback" },
  });
  assert.equal(signUpResult.error, null);
  assert.equal(signUpResult.data.session, null);
  assert.equal(state.challenge?.length, 43);
  assert.equal(
    state.redirectTo,
    "http://localhost:3100/auth/callback",
  );
  const verifierBefore = jar
    .getAll()
    .filter(({ name }) => name.endsWith("-code-verifier"));
  assert.ok(verifierBefore.length > 0, "signup should store PKCE verifier cookies");
  assert.ok(
    jar.has("sb-example-auth-token-code-verifier"),
    "legacy verifier cookie should exist",
  );

  // 2. Proxy must not refresh the callback path or clear verifier cookies.
  assert.equal(shouldSkipSessionRefresh("/auth/callback"), true);
  await refreshSupabaseSession(
    {
      config,
      requestCookies: jar.requestCookies(),
      createResponse() {
        return { setCookie: () => undefined, setHeader: () => undefined };
      },
    },
    (received, cookieMethods) => {
      const client = createServerClient(
        received.url,
        received.publishableKey,
        { cookies: cookieMethods, global: { fetch: fetchImpl } },
      );
      return client;
    },
  );
  assert.deepEqual(
    jar
      .getAll()
      .filter(({ name }) => name.endsWith("-code-verifier")),
    verifierBefore,
  );

  // 3. Callback exchanges the code with the preserved verifier.
  const callbackClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const callbackResult = await runConfirmationCallback({
    code: "mock-auth-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: (code) => exchangeConfirmationCode(callbackClient, code),
  });
  assert.deepEqual(callbackResult, {
    redirectTo: "/home",
    confirmed: true,
  });
  assert.equal(state.authCode, "mock-auth-code");
  assert.equal(state.verifierMatches, true);
  assert.equal(state.tokenCalls, 1);

  // 4. Session cookie is persisted for later requests.
  assert.equal(hasAuthSessionCookie(jar.getAll()), true);
  assert.ok(
    jar.has("sb-example-auth-token"),
    "session cookie should be written after exchange",
  );
});

test("signup persists a session cookie immediately when Supabase returns a session", async () => {
  const jar = new CookieJar();
  const { fetchImpl, state } = installMockFetch({ signupSession: true });
  const signupClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const result = await signupClient.auth.signUp({
    email: "student@example.com",
    password: "test-password",
    options: { emailRedirectTo: "http://localhost:3100/auth/callback" },
  });
  assert.equal(result.error, null);
  assert.ok(result.data.session, "signup should return a session when confirmation is off");
  assert.equal(
    state.redirectTo,
    "http://localhost:3100/auth/callback",
  );
  assert.equal(hasAuthSessionCookie(jar.getAll()), true);
  assert.ok(
    jar.has("sb-example-auth-token"),
    "session cookie should be written right after signup",
  );

  const verified = await signupClient.auth.getUser();
  assert.equal(verified.error, null);
  assert.equal(verified.data.user?.id, "user-1");
});

test("callback handles missing authorization code without a token request", async () => {
  const jar = new CookieJar();
  const { fetchImpl, state } = installMockFetch();
  const client = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const result = await runConfirmationCallback({
    code: null,
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: (code) => exchangeConfirmationCode(client, code),
  });
  assert.deepEqual(result, {
    redirectTo: "/login?confirmation=invalid",
    confirmed: false,
  });
  assert.equal(state.tokenCalls ?? 0, 0);
  assert.equal(hasAuthSessionCookie(jar.getAll()), false);
});

test("callback rejects an invalid or expired code and does not persist a session", async () => {
  const jar = new CookieJar();
  const { fetchImpl, state } = installMockFetch({ tokenError: true });
  const signupClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  await signupClient.auth.signUp({
    email: "student@example.com",
    password: "test-password",
    options: { emailRedirectTo: "http://localhost:3100/auth/callback" },
  });

  const callbackClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const result = await runConfirmationCallback({
    code: "expired-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: (code) => exchangeConfirmationCode(callbackClient, code),
  });
  assert.deepEqual(result, {
    redirectTo: "/login?confirmation=invalid",
    confirmed: false,
  });
  assert.equal(state.tokenCalls, 1);
  assert.equal(hasAuthSessionCookie(jar.getAll()), false);

  const expired = await runConfirmationCallback({
    code: null,
    error: "access_denied",
    errorCode: "otp_expired",
    isConfigured: true,
    exchange: async () => {
      throw new Error("exchange should not run for expired links");
    },
  });
  assert.deepEqual(expired, {
    redirectTo: "/login?confirmation=expired",
    confirmed: false,
  });
});

test("callback reports an already-used code as invalid without a session", async () => {
  const jar = new CookieJar();
  const { fetchImpl, state } = installMockFetch({ tokenError: true });
  const signupClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  await signupClient.auth.signUp({
    email: "student@example.com",
    password: "test-password",
    options: { emailRedirectTo: "http://localhost:3100/auth/callback" },
  });

  const callbackClient = createServerClient(config.url, config.publishableKey, {
    cookies: jar.cookieMethods,
    global: { fetch: fetchImpl },
  });
  const first = await runConfirmationCallback({
    code: "used-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: (code) => exchangeConfirmationCode(callbackClient, code),
  });
  assert.deepEqual(first, {
    redirectTo: "/login?confirmation=invalid",
    confirmed: false,
  });
  assert.equal(state.tokenCalls, 1);
  assert.equal(hasAuthSessionCookie(jar.getAll()), false);
});
