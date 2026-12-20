"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { catchFailures, FAILURE_MESSAGE } from "@/lib/action-failures";
import type { ActionState } from "@/lib/types";
import { FieldError } from "./FieldError";
import { SubmitButton } from "./SubmitButton";

type AddFormProps = {
  id: string;
  label: string;
  placeholder: string;
  fieldName: string;
  maxLength: number;
  submitLabel: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Hidden fields sent with each submit, e.g. the parent list id. */
  fields?: Record<string, string>;
  autoFocus?: boolean;
  /** Optional extra fields shown under the main input, e.g. a due date. */
  extra?: ReactNode;
};

/** Single-field "add" form. Enter submits; focus stays put for the next entry. */
export function AddForm({
  id,
  label,
  placeholder,
  fieldName,
  maxLength,
  submitLabel,
  action,
  fields = {},
  autoFocus = false,
  extra,
}: AddFormProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    catchFailures(action, (formData) => ({
      error: FAILURE_MESSAGE,
      value: String(formData.get(fieldName) ?? ""),
    })),
    {},
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = `${id}-error`;

  useEffect(() => {
    if (state.ok) inputRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} noValidate className="space-y-1.5">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          name={fieldName}
          maxLength={maxLength}
          placeholder={placeholder}
          autoComplete="off"
          autoFocus={autoFocus}
          ref={inputRef}
          // The form resets after each submit; re-mount to keep a rejected value.
          key={state.value}
          defaultValue={state.value}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? errorId : undefined}
          className="input"
        />
        <SubmitButton pendingLabel="Adding…" className="shrink-0">
          {submitLabel}
        </SubmitButton>
      </div>
      {extra}
      <FieldError id={errorId} message={state.error} />
    </form>
  );
}
