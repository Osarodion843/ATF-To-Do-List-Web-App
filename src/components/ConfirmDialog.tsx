"use client";

import { useActionState, useId, useRef, type ReactNode } from "react";
import { callSafely } from "@/lib/action-failures";
import type { ActionState } from "@/lib/types";
import { SubmitButton } from "./SubmitButton";

type ConfirmDialogProps = {
  /** Visible text or icon of the button that opens the dialog. */
  trigger: ReactNode;
  triggerLabel: string;
  triggerClassName?: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Hidden form fields sent with the confirmation, e.g. the record id. */
  fields: Record<string, string>;
  disabled?: boolean;
};

/**
 * A modal confirmation built on the native <dialog>: showModal() keeps focus
 * inside the dialog and Escape closes it.
 */
export function ConfirmDialog({
  trigger,
  triggerLabel,
  triggerClassName = "btn btn-secondary",
  title,
  description,
  confirmLabel,
  pendingLabel,
  action,
  fields,
  disabled = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const [state, formAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await callSafely(() => action(prev, formData));
      if (result.ok) dialogRef.current?.close();
      return result;
    },
    {},
  );

  return (
    <>
      <button
        type="button"
        aria-label={triggerLabel}
        disabled={disabled}
        onClick={() => dialogRef.current?.showModal()}
        className={triggerClassName}
      >
        {trigger}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-line bg-surface p-5 text-ink shadow-xl backdrop:bg-black/40"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div id={descriptionId} className="mt-2 text-muted">
          {description}
        </div>
        {state.error && (
          <p role="alert" className="alert-error mt-4">
            {state.error}
          </p>
        )}
        <form action={formAction} className="mt-5 flex justify-end gap-2">
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <SubmitButton variant="danger" pendingLabel={pendingLabel}>
            {confirmLabel}
          </SubmitButton>
        </form>
      </dialog>
    </>
  );
}
