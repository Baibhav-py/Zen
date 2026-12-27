import type { AuthFieldErrors } from "./validation.ts";

export type AuthFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: AuthFieldErrors;
};

export function canSubmitLogin(input: {
  isConfigured: boolean;
  isPending: boolean;
}): boolean {
  return input.isConfigured && !input.isPending;
}

export function canSubmitSignUp(input: {
  isConfigured: boolean;
  isPending: boolean;
}): boolean {
  return input.isConfigured && !input.isPending;
}

export function canSubmitDemoLogin(input: {
  isConfigured: boolean;
  demoConfigured: boolean;
  isDemoPending: boolean;
}): boolean {
  return input.isConfigured && input.demoConfigured && !input.isDemoPending;
}

export function shouldShowServerError(input: {
  isConfigured: boolean;
  status: AuthFormState["status"];
  hasMessage: boolean;
}): boolean {
  return input.isConfigured && input.status === "error" && input.hasMessage;
}

export function shouldShowConfirmationNotice(input: {
  isConfigured: boolean;
  message: string | null | undefined;
}): boolean {
  return input.isConfigured && Boolean(input.message);
}
