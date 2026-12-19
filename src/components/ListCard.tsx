"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { deleteList, renameList } from "@/lib/actions/lists";
import type { ActionState, ListSummary } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { FieldError } from "./FieldError";
import { OpenCount } from "./OpenCount";
import { SubmitButton } from "./SubmitButton";

export function ListCard({ list }: { list: ListSummary }) {
  const [editing, setEditing] = useState(false);
  const renameButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  function stopEditing() {
    returnFocus.current = true;
    setEditing(false);
  }

  // After saving or cancelling, put keyboard focus back on "Rename".
  useEffect(() => {
    if (!editing && returnFocus.current) {
      returnFocus.current = false;
      renameButtonRef.current?.focus();
    }
  }, [editing]);

  const [state, formAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await renameList(prev, formData);
      if (result.ok) stopEditing();
      return result;
    },
    {},
  );
  const errorId = `rename-error-${list.id}`;

  if (editing) {
    return (
      <li className="rounded-xl border border-line bg-surface p-3">
        <form action={formAction} noValidate className="space-y-1.5">
          <input type="hidden" name="id" value={list.id} />
          <label htmlFor={`rename-${list.id}`} className="sr-only">
            List name
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={`rename-${list.id}`}
              name="name"
              maxLength={100}
              autoFocus
              autoComplete="off"
              defaultValue={state.value ?? list.name}
              key={state.value}
              onKeyDown={(event) => {
                if (event.key === "Escape") stopEditing();
              }}
              aria-invalid={state.error ? true : undefined}
              aria-describedby={state.error ? errorId : undefined}
              className="input min-w-0 flex-1 basis-48"
            />
            <div className="flex gap-2">
              <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
              <button
                type="button"
                onClick={stopEditing}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
          <FieldError id={errorId} message={state.error} />
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4">
      <Link
        href={`/lists/${list.id}`}
        className="flex min-h-11 min-w-0 flex-1 flex-col justify-center py-1 hover:underline"
      >
        <span className="truncate font-medium">{list.name}</span>
        <OpenCount open={list.open_count} className="text-sm text-muted" />
      </Link>
      <button
        ref={renameButtonRef}
        type="button"
        onClick={() => setEditing(true)}
        aria-label={`Rename ${list.name}`}
        className="btn btn-ghost"
      >
        Rename
      </button>
      <ConfirmDialog
        trigger="Delete"
        triggerLabel={`Delete ${list.name}`}
        triggerClassName="btn btn-ghost text-danger"
        title="Delete this list?"
        description={
          <p>
            <strong className="text-ink">{list.name}</strong> and all of its
            items will be permanently deleted.
          </p>
        }
        confirmLabel="Delete list"
        pendingLabel="Deleting…"
        action={deleteList}
        fields={{ id: list.id }}
      />
    </li>
  );
}
