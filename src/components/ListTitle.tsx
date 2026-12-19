"use client";

import { renameList } from "@/lib/actions/lists";
import { InlineTextForm } from "./InlineTextForm";
import { useInlineEdit } from "./useInlineEdit";

/** The list page heading, renamable in place. */
export function ListTitle({ listId, name }: { listId: string; name: string }) {
  const { editing, triggerRef, start, stop } = useInlineEdit();

  if (editing) {
    return (
      <InlineTextForm
        id={`title-${listId}`}
        label="List name"
        fieldName="name"
        initialValue={name}
        maxLength={100}
        fields={{ id: listId }}
        action={renameList}
        onDone={stop}
        inputClassName="text-lg font-semibold"
      />
    );
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <h1 className="min-w-0 pt-1.5 text-2xl font-semibold break-words">
        {name}
      </h1>
      <button
        ref={triggerRef}
        type="button"
        onClick={start}
        aria-label={`Rename ${name}`}
        className="btn btn-ghost shrink-0"
      >
        Rename
      </button>
    </div>
  );
}
