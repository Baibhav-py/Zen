import assert from "node:assert/strict";
import { test } from "node:test";
import {
  normalizeEmail,
  validateLoginInput,
  validateSignUpInput,
} from "../../src/features/identity/validation.ts";

test("normalizeEmail trims and lowercases", () => {
  assert.equal(normalizeEmail("  Student@Example.COM "), "student@example.com");
});

test("login validation requires email and password", () => {
  const result = validateLoginInput({ email: "", password: "" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.fieldErrors.email, "Enter your email address.");
    assert.equal(result.fieldErrors.password, "Enter your password.");
  }
});

test("login validation rejects an invalid email address", () => {
  const result = validateLoginInput({
    email: "not-an-email",
    password: "secret-password",
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.fieldErrors.email, "Enter a valid email address.");
    assert.equal(result.fieldErrors.password, undefined);
  }
});

test("login validation accepts valid input", () => {
  const result = validateLoginInput({
    email: " Student@Example.com ",
    password: "secret-password",
  });
  assert.deepEqual(result, {
    ok: true,
    email: "student@example.com",
    password: "secret-password",
  });
});

test("signup validation rejects a short password", () => {
  const result = validateSignUpInput({
    email: "student@example.com",
    password: "short",
    confirmPassword: "short",
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.fieldErrors.password, "Use at least 8 characters.");
  }
});

test("signup validation rejects mismatched passwords", () => {
  const result = validateSignUpInput({
    email: "student@example.com",
    password: "password-one",
    confirmPassword: "password-two",
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.fieldErrors.confirmPassword, "Passwords do not match.");
  }
});

test("signup validation requires confirmation", () => {
  const result = validateSignUpInput({
    email: "student@example.com",
    password: "password-one",
    confirmPassword: "",
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.fieldErrors.confirmPassword, "Confirm your password.");
  }
});

test("signup validation accepts valid input", () => {
  const result = validateSignUpInput({
    email: "New@Example.com",
    password: "password-one",
    confirmPassword: "password-one",
  });
  assert.deepEqual(result, {
    ok: true,
    email: "new@example.com",
    password: "password-one",
  });
});
