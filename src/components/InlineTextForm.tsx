"use client";

import { useActionState, type ReactNode } from "react";
import { catchFailures, FAILURE_MESSAGE } from "@/lib/action-failures";
import type { ActionState } from "@/lib/types";
import { FieldError } from "./FieldError";
import { SubmitButton } from "./SubmitButton";

type InlineTextFormProps = {
  /** Unique per record, used for the input and error ids. */
  id: string;
  label: string;
  fieldName: string;
  initialValue: string;
  maxLength: number;
  /** Hidden fields sent with the edit, e.g. the record id. */
  fields: Record<string, string>;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  onDone: () => void;
  inputClassName?: string;
  /** Optional extra fields shown under the text input, e.g. a due date. */
  extra?: ReactNode;
};

/** Edit-in-place text form: Enter saves, Escape or Cancel leaves unchanged. */
export function InlineTextForm({
  id,
  label,
  fieldName,
  initialValue,
  maxLength,
  fields,
  action,
  onDone,
  inputClassName = "",
  extra,
}: InlineTextFormProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    catchFailures(
      async (prev, formData) => {
        const result = await action(prev, formData);
        if (result.ok) onDone();
        return result;
      },
      (formData) => ({
        error: FAILURE_MESSAGE,
        value: String(formData.get(fieldName) ?? ""),
      }),
    ),
    {},
  );
  const inputId = `edit-${id}`;
  const errorId = `edit-error-${id}`;

  return (
    <form
      action={formAction}
      noValidate
      onKeyDown={(event) => {
        if (event.key === "Escape") onDone();
      }}
      className="w-full space-y-1.5"
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={inputId}
          name={fieldName}
          maxLength={maxLength}
          autoFocus
          autoComplete="off"
          // The form resets after each submit; re-mount to keep a rejected value.
          key={state.value}
          defaultValue={state.value ?? initialValue}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? errorId : undefined}
          className={`input min-w-0 flex-1 basis-48 ${inputClassName}`}
        />
        <div className="flex gap-2">
          <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
          <button type="button" onClick={onDone} className="btn btn-secondary">
            Cancel
          </button>
        </div>
      </div>
      {extra}
      <FieldError id={errorId} message={state.error} />
    </form>
  );
}
