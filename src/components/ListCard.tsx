"use client";

import Link from "next/link";
import { deleteList, renameList } from "@/lib/actions/lists";
import type { ListSummary } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { InlineTextForm } from "./InlineTextForm";
import { OpenCount } from "./OpenCount";
import { useInlineEdit } from "./useInlineEdit";

export function ListCard({ list }: { list: ListSummary }) {
  const { editing, triggerRef, start, stop } = useInlineEdit();

  if (editing) {
    return (
      <li className="rounded-xl border border-line bg-surface p-3">
        <InlineTextForm
          id={list.id}
          label="List name"
          fieldName="name"
          initialValue={list.name}
          maxLength={100}
          fields={{ id: list.id }}
          action={renameList}
          onDone={stop}
        />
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
        ref={triggerRef}
        type="button"
        onClick={start}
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
