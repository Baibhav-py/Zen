export type AuthFieldErrors = {
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export type LoginValidationResult =
  | { ok: true; email: string; password: string }
  | { ok: false; fieldErrors: AuthFieldErrors };

export type SignUpValidationResult =
  | { ok: true; email: string; password: string }
  | { ok: false; fieldErrors: AuthFieldErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): LoginValidationResult {
  const email = normalizeEmail(input.email);
  const fieldErrors: AuthFieldErrors = {};

  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (!input.password) {
    fieldErrors.password = "Enter your password.";
  }

  if (fieldErrors.email || fieldErrors.password) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, email, password: input.password };
}

export function validateSignUpInput(input: {
  email: string;
  password: string;
  confirmPassword: string;
}): SignUpValidationResult {
  const email = normalizeEmail(input.email);
  const fieldErrors: AuthFieldErrors = {};

  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (!input.password) {
    fieldErrors.password = "Enter a password.";
  } else if (input.password.length < 8) {
    fieldErrors.password = "Use at least 8 characters.";
  } else if (input.password.length > 72) {
    fieldErrors.password = "Use 72 characters or fewer.";
  }

  if (!input.confirmPassword) {
    fieldErrors.confirmPassword = "Confirm your password.";
  } else if (input.confirmPassword !== input.password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (fieldErrors.email || fieldErrors.password || fieldErrors.confirmPassword) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, email, password: input.password };
}
