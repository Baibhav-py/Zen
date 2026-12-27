"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { signUpAction } from "@/features/identity/actions";
import {
  canSubmitSignUp,
  shouldShowServerError,
  type AuthFormState,
} from "@/features/identity/form-state";
import {
  validateSignUpInput,
  type AuthFieldErrors,
} from "@/features/identity/validation";

const initialState: AuthFormState = { status: "idle" };

type SignupFormProps = Readonly<{
  isConfigured: boolean;
}>;

const labelClassName = "block text-sm font-medium text-neutral-800";
const inputClassName =
  "mt-1 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 shadow-sm outline-none placeholder:text-neutral-400 focus-visible:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900/20 aria-invalid:border-red-600";
const errorClassName = "mt-1 text-sm text-red-700";
const primaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60";
const bannerClassName =
  "rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800";

export function SignupForm({ isConfigured }: SignupFormProps) {
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    initialState,
  );
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});

  const errors =
    Object.keys(fieldErrors).length > 0 ? fieldErrors : (state.fieldErrors ?? {});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitSignUp({ isConfigured, isPending })) {
      return;
    }
    const formData = new FormData(event.currentTarget);
    const validation = validateSignUpInput({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      return;
    }
    setFieldErrors({});
    formAction(formData);
  }

  return (
    <div className="mt-8">
      {!isConfigured ? (
        <p
          id="signup-config-warning"
          role="status"
          className="mb-6 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          Authentication is not set up yet. Add the Supabase settings to
          .env.local and restart the server. Sign up is disabled until setup is
          complete.
        </p>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          role="status"
          className="mb-6 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900"
        >
          <p>{state.message}</p>
          <p className="mt-1">
            <Link
              href="/login"
              className="font-medium underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-900"
            >
              Go to login
            </Link>
          </p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {shouldShowServerError({
          isConfigured,
          status: state.status,
          hasMessage: Boolean(state.message),
        }) ? (
          <p role="alert" className={bannerClassName}>
            {state.message}
          </p>
        ) : null}

        <div>
          <label htmlFor="signup-email" className={labelClassName}>
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            disabled={!isConfigured}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            className={inputClassName}
          />
          {errors.email ? (
            <p id="signup-email-error" className={errorClassName}>
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="signup-password" className={labelClassName}>
            Password
          </label>
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            disabled={!isConfigured}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password
                ? "signup-password-error"
                : "signup-password-hint"
            }
            className={inputClassName}
          />
          <p id="signup-password-hint" className="mt-1 text-xs text-neutral-600">
            Use at least 8 characters.
          </p>
          {errors.password ? (
            <p id="signup-password-error" className={errorClassName}>
              {errors.password}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="signup-confirm-password" className={labelClassName}>
            Confirm password
          </label>
          <input
            id="signup-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            disabled={!isConfigured}
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={
              errors.confirmPassword
                ? "signup-confirm-password-error"
                : undefined
            }
            className={inputClassName}
          />
          {errors.confirmPassword ? (
            <p id="signup-confirm-password-error" className={errorClassName}>
              {errors.confirmPassword}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={!canSubmitSignUp({ isConfigured, isPending })}
          aria-busy={isPending ? true : undefined}
          aria-describedby={!isConfigured ? "signup-config-warning" : undefined}
          className={primaryButtonClassName}
        >
          {isPending ? "Creating account..." : "Create account"}
        </button>
      </form>
    </div>
  );
}
