"use client";

import { useActionState, useState, type FormEvent } from "react";
import { demoSignInAction, signInAction } from "@/features/identity/actions";
import {
  canSubmitDemoLogin,
  canSubmitLogin,
  shouldShowConfirmationNotice,
  shouldShowServerError,
  type AuthFormState,
} from "@/features/identity/form-state";
import {
  validateLoginInput,
  type AuthFieldErrors,
} from "@/features/identity/validation";

const initialState: AuthFormState = { status: "idle" };

type LoginFormProps = Readonly<{
  isConfigured: boolean;
  demoConfigured: boolean;
  noticeMessage?: string | null;
}>;

const labelClassName = "block text-sm font-medium text-neutral-800";
const inputClassName =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 shadow-sm outline-none placeholder:text-neutral-400 focus-visible:border-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-900/20 aria-invalid:border-red-600";
const errorClassName = "mt-1 text-sm text-red-700";
const primaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClassName =
  "inline-flex w-full items-center justify-center rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed disabled:opacity-60";
const bannerClassName =
  "rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800";

export function LoginForm({
  isConfigured,
  demoConfigured,
  noticeMessage,
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    initialState,
  );
  const [demoState, demoFormAction, isDemoPending] = useActionState(
    demoSignInAction,
    initialState,
  );
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const errors =
    Object.keys(fieldErrors).length > 0 ? fieldErrors : (state.fieldErrors ?? {});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitLogin({ isConfigured, isPending })) {
      return;
    }
    const formData = new FormData(event.currentTarget);
    const validation = validateLoginInput({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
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
          id="login-config-warning"
          role="status"
          className="mb-6 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          Authentication is not set up yet. Add the Supabase settings to
          .env.local and restart the server. Log in is disabled until setup is
          complete.
        </p>
      ) : null}

      {shouldShowConfirmationNotice({ isConfigured, message: noticeMessage }) ? (
        <p role="alert" className={`${bannerClassName} mb-6`}>
          {noticeMessage}
        </p>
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
          <label htmlFor="login-email" className={labelClassName}>
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            disabled={!isConfigured}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className={`${inputClassName} mt-1`}
          />
          {errors.email ? (
            <p id="login-email-error" className={errorClassName}>
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="login-password" className={labelClassName}>
            Password
          </label>
          <div className="relative mt-1">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              disabled={!isConfigured}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              className={`${inputClassName} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 rounded-md px-3 text-sm font-medium text-neutral-700 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password ? (
            <p id="login-password-error" className={errorClassName}>
              {errors.password}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={!canSubmitLogin({ isConfigured, isPending })}
          aria-busy={isPending ? true : undefined}
          aria-describedby={!isConfigured ? "login-config-warning" : undefined}
          className={primaryButtonClassName}
        >
          {isPending ? "Logging in..." : "Log in"}
        </button>
      </form>

      <div className="mt-6 border-t border-neutral-200 pt-5">
        <form action={demoFormAction}>
          <button
            type="submit"
            disabled={
              !canSubmitDemoLogin({ isConfigured, demoConfigured, isDemoPending })
            }
            aria-describedby="demo-login-note"
            className={secondaryButtonClassName}
          >
            {isDemoPending ? "Logging in..." : "Demo login (demo only)"}
          </button>
        </form>
        <p id="demo-login-note" className="mt-2 text-xs text-neutral-600">
          {demoConfigured
            ? "Signs in with the shared demo account. Demo data isolation is not ready yet."
            : "Demo login is not ready. The demo account has not been created yet."}
        </p>
        {demoState.status === "error" && demoState.message ? (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {demoState.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
