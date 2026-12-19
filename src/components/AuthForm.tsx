"use client";

import Link from "next/link";
import { useActionState } from "react";
import { catchFailures, FAILURE_MESSAGE } from "@/lib/action-failures";
import { logIn, signUp, type AuthFormState } from "@/lib/actions/auth";
import { FieldError } from "./FieldError";
import { SubmitButton } from "./SubmitButton";

const MODES = {
  login: {
    action: logIn,
    submit: "Log in",
    pending: "Logging in…",
    passwordAutoComplete: "current-password",
    switchText: "New here?",
    switchLink: { href: "/signup", label: "Create an account" },
  },
  signup: {
    action: signUp,
    submit: "Create account",
    pending: "Creating account…",
    passwordAutoComplete: "new-password",
    switchText: "Already have an account?",
    switchLink: { href: "/login", label: "Log in" },
  },
} as const;

export function AuthForm({ mode }: { mode: keyof typeof MODES }) {
  const config = MODES[mode];
  const [state, formAction] = useActionState<AuthFormState, FormData>(
    catchFailures(config.action, (formData) => ({
      formError: FAILURE_MESSAGE,
      email: String(formData.get("email") ?? ""),
    })),
    {},
  );
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;

  return (
    // noValidate: the server's messages are the single source of truth.
    <form action={formAction} noValidate className="space-y-5">
      {state.formError && (
        <p role="alert" className="alert-error">
          {state.formError}
        </p>
      )}
      {state.accountExists && (
        <p role="alert" className="alert-error">
          An account with this email already exists.{" "}
          <Link href="/login" className="font-medium underline">
            Log in instead.
          </Link>
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={state.email}
          key={state.email}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "email-error" : undefined}
          className="input"
        />
        <FieldError id="email-error" message={emailError} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={config.passwordAutoComplete}
          aria-invalid={passwordError ? true : undefined}
          aria-describedby={
            passwordError
              ? "password-error"
              : mode === "signup"
                ? "password-hint"
                : undefined
          }
          className="input"
        />
        {mode === "signup" && !passwordError && (
          <p id="password-hint" className="text-sm text-muted">
            At least 8 characters.
          </p>
        )}
        <FieldError id="password-error" message={passwordError} />
      </div>

      <SubmitButton pendingLabel={config.pending} className="w-full">
        {config.submit}
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        {config.switchText}{" "}
        <Link href={config.switchLink.href} className="link">
          {config.switchLink.label}
        </Link>
      </p>
    </form>
  );
}
