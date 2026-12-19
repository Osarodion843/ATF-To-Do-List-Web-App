"use client";

import { useActionState, useEffect, useRef } from "react";
import { createList } from "@/lib/actions/lists";
import type { ActionState } from "@/lib/types";
import { FieldError } from "./FieldError";
import { SubmitButton } from "./SubmitButton";

export function NewListForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    createList,
    {},
  );
  const inputRef = useRef<HTMLInputElement>(null);

  // Stay in the field after adding, so several lists can be typed in a row.
  useEffect(() => {
    if (state.ok) inputRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} noValidate className="space-y-1.5">
      <label htmlFor="new-list-name" className="label">
        New list
      </label>
      <div className="flex gap-2">
        <input
          id="new-list-name"
          name="name"
          maxLength={100}
          placeholder="e.g. Groceries"
          autoComplete="off"
          autoFocus={autoFocus}
          ref={inputRef}
          // The form resets after each submit; re-mount to restore a rejected value.
          key={state.value}
          defaultValue={state.value}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "new-list-error" : undefined}
          className="input"
        />
        <SubmitButton pendingLabel="Adding…" className="shrink-0">
          Add list
        </SubmitButton>
      </div>
      <FieldError id="new-list-error" message={state.error} />
    </form>
  );
}
