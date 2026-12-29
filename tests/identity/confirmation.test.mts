import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AUTH_CALLBACK_PATH,
  buildEmailRedirectTo,
  exchangeConfirmationCode,
  getCallbackPrecheckNotice,
  getConfirmationMessage,
  getLoginNoticePath,
  runConfirmationCallback,
} from "../../src/features/identity/confirmation.ts";

function headerReader(values: Record<string, string>) {
  const lower = new Map(
    Object.entries(values).map(([key, value]) => [key.toLowerCase(), value]),
  );
  return {
    get(name: string) {
      return lower.get(name.toLowerCase()) ?? null;
    },
  };
}

test("buildEmailRedirectTo uses the request origin and callback path", () => {
  assert.equal(
    buildEmailRedirectTo(
      headerReader({
        origin: "https://study.example.com",
        host: "internal.example.com",
      }),
    ),
    "https://study.example.com/auth/callback",
  );
  assert.equal(AUTH_CALLBACK_PATH, "/auth/callback");
});

test("buildEmailRedirectTo strips origin path, query, and hash", () => {
  assert.equal(
    buildEmailRedirectTo(
      headerReader({ origin: "https://study.example.com/other?x=1#frag" }),
    ),
    "https://study.example.com/auth/callback",
  );
});

test("buildEmailRedirectTo falls back to forwarded host and protocol", () => {
  assert.equal(
    buildEmailRedirectTo(
      headerReader({
        "x-forwarded-host": "study.example.com",
        "x-forwarded-proto": "https",
      }),
    ),
    "https://study.example.com/auth/callback",
  );
  assert.equal(
    buildEmailRedirectTo(headerReader({ host: "localhost:3000" })),
    "http://localhost:3000/auth/callback",
  );
});

test("buildEmailRedirectTo rejects unsafe or missing origins", () => {
  assert.equal(
    buildEmailRedirectTo(headerReader({ origin: "javascript:alert(1)" })),
    undefined,
  );
  assert.equal(
    buildEmailRedirectTo(headerReader({ origin: "not-a-url" })),
    undefined,
  );
  assert.equal(buildEmailRedirectTo(headerReader({})), undefined);
});

test("getCallbackPrecheckNotice classifies expired and invalid links", () => {
  assert.equal(
    getCallbackPrecheckNotice({
      code: null,
      error: "access_denied",
      errorCode: "otp_expired",
    }),
    "expired",
  );
  assert.equal(
    getCallbackPrecheckNotice({
      code: null,
      error: null,
      errorCode: "otp_expired",
    }),
    "expired",
  );
  assert.equal(
    getCallbackPrecheckNotice({
      code: null,
      error: "access_denied",
      errorCode: null,
    }),
    "invalid",
  );
  assert.equal(
    getCallbackPrecheckNotice({
      code: null,
      error: null,
      errorCode: "unexpected",
    }),
    "invalid",
  );
  assert.equal(
    getCallbackPrecheckNotice({ code: null, error: null, errorCode: null }),
    "invalid",
  );
  assert.equal(
    getCallbackPrecheckNotice({
      code: "pkce-code",
      error: null,
      errorCode: null,
    }),
    null,
  );
});

test("exchangeConfirmationCode returns /home when a session is created", async () => {
  const codes: string[] = [];
  const result = await exchangeConfirmationCode(
    {
      auth: {
        async exchangeCodeForSession(code: string) {
          codes.push(code);
          return { data: { session: { access_token: "mock" } }, error: null };
        },
      },
    },
    "pkce-code",
  );
  assert.deepEqual(result, { ok: true, redirectTo: "/home" });
  assert.deepEqual(codes, ["pkce-code"]);
});

test("exchangeConfirmationCode rejects expired, used, or invalid links", async () => {
  const result = await exchangeConfirmationCode(
    {
      auth: {
        async exchangeCodeForSession() {
          return {
            data: null,
            error: { message: "invalid flow state" },
          };
        },
      },
    },
    "used-code",
  );
  assert.deepEqual(result, { ok: false, notice: "invalid" });
});

test("exchangeConfirmationCode rejects a response with no session", async () => {
  const result = await exchangeConfirmationCode(
    {
      auth: {
        async exchangeCodeForSession() {
          return { data: { session: null }, error: null };
        },
      },
    },
    "pkce-code",
  );
  assert.deepEqual(result, { ok: false, notice: "invalid" });
});

test("exchangeConfirmationCode handles missing codes and thrown errors", async () => {
  let calls = 0;
  const missing = await exchangeConfirmationCode(
    {
      auth: {
        async exchangeCodeForSession() {
          calls += 1;
          return { data: { session: null }, error: null };
        },
      },
    },
    null,
  );
  assert.deepEqual(missing, { ok: false, notice: "invalid" });
  assert.equal(calls, 0);

  const failed = await exchangeConfirmationCode(
    {
      auth: {
        async exchangeCodeForSession() {
          throw new Error("network");
        },
      },
    },
    "pkce-code",
  );
  assert.deepEqual(failed, { ok: false, notice: "failed" });
});

test("confirmation callback redirects expired links to a safe login notice", async () => {
  let exchangeCalls = 0;
  const expired = await runConfirmationCallback({
    code: null,
    error: "access_denied",
    errorCode: "otp_expired",
    isConfigured: true,
    exchange: async () => {
      exchangeCalls += 1;
      return { ok: true, redirectTo: "/home" };
    },
  });
  assert.equal(exchangeCalls, 0);
  assert.deepEqual(expired, {
    redirectTo: "/login?confirmation=expired",
    confirmed: false,
  });

  const invalid = await runConfirmationCallback({
    code: null,
    error: "access_denied",
    errorCode: null,
    isConfigured: true,
    exchange: async () => {
      exchangeCalls += 1;
      return { ok: true, redirectTo: "/home" };
    },
  });
  assert.equal(exchangeCalls, 0);
  assert.deepEqual(invalid, {
    redirectTo: "/login?confirmation=invalid",
    confirmed: false,
  });
});

test("confirmation callback redirects to /login without exchange when unconfigured", async () => {
  let exchangeCalls = 0;
  const result = await runConfirmationCallback({
    code: "pkce-code",
    error: null,
    errorCode: null,
    isConfigured: false,
    exchange: async () => {
      exchangeCalls += 1;
      return { ok: true, redirectTo: "/home" };
    },
  });
  assert.equal(exchangeCalls, 0);
  assert.deepEqual(result, { redirectTo: "/login", confirmed: false });
});

test("confirmation callback redirects to /home on a successful exchange", async () => {
  const codes: Array<string | null> = [];
  const result = await runConfirmationCallback({
    code: "pkce-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: async (code) => {
      codes.push(code);
      return { ok: true, redirectTo: "/home" };
    },
  });
  assert.deepEqual(codes, ["pkce-code"]);
  assert.deepEqual(result, { redirectTo: "/home", confirmed: true });
});

test("confirmation callback redirects failed exchanges to safe login notices", async () => {
  const invalid = await runConfirmationCallback({
    code: "used-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: async () => ({ ok: false, notice: "invalid" }),
  });
  assert.deepEqual(invalid, {
    redirectTo: "/login?confirmation=invalid",
    confirmed: false,
  });

  const failed = await runConfirmationCallback({
    code: "pkce-code",
    error: null,
    errorCode: null,
    isConfigured: true,
    exchange: async () => ({ ok: false, notice: "failed" }),
  });
  assert.deepEqual(failed, {
    redirectTo: "/login?confirmation=failed",
    confirmed: false,
  });
});

test("confirmation messages accept only known keys", () => {
  assert.match(getConfirmationMessage("expired") ?? "", /expired/i);
  assert.match(getConfirmationMessage("invalid") ?? "", /invalid|already/i);
  assert.match(getConfirmationMessage("failed") ?? "", /could not/i);
  assert.equal(getConfirmationMessage("https://evil.example"), null);
  assert.equal(getConfirmationMessage(undefined), null);
  assert.equal(
    getConfirmationMessage(["expired", "ignored"]),
    getConfirmationMessage("expired"),
  );
});

test("getLoginNoticePath uses fixed login paths and known notices", () => {
  assert.equal(getLoginNoticePath("expired"), "/login?confirmation=expired");
  assert.equal(getLoginNoticePath("invalid"), "/login?confirmation=invalid");
  assert.equal(getLoginNoticePath(null), "/login");
});
