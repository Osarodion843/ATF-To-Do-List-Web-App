"use client";

import { editItem } from "@/lib/actions/items";
import { toLocalInputValue, withDueAt } from "@/lib/due-dates";
import type { Item } from "@/lib/types";
import { DueInput } from "./DueInput";
import { InlineTextForm } from "./InlineTextForm";
import { LocalDateTime } from "./LocalDateTime";
import { useInlineEdit } from "./useInlineEdit";

type ItemRowProps = {
  item: Item;
  overdue: boolean;
  onToggle: (item: Item) => void;
  onDelete: (item: Item) => void;
};

const editItemWithDue = withDueAt(editItem);

export function ItemRow({ item, overdue, onToggle, onDelete }: ItemRowProps) {
  const { editing, triggerRef, start, stop } = useInlineEdit();
  const checkboxId = `item-${item.id}`;
  const dueId = `due-${item.id}`;

  if (editing) {
    return (
      <li className="p-3">
        <InlineTextForm
          id={item.id}
          label="Item text"
          fieldName="text"
          initialValue={item.text}
          maxLength={500}
          fields={{ id: item.id }}
          action={editItemWithDue}
          onDone={stop}
          extra={
            <DueInput
              id={`edit-due-${item.id}`}
              defaultValue={toLocalInputValue(item.due_at)}
            />
          }
        />
      </li>
    );
  }

  return (
    // Overdue: a red edge plus the word "Overdue", never colour alone.
    <li
      className={`flex items-center gap-1 py-1 pr-1 pl-3 ${overdue ? "border-l-4 border-l-danger pl-2" : ""}`}
    >
      <div className="min-w-0 flex-1 py-1">
        <label
          htmlFor={checkboxId}
          className="flex min-h-11 cursor-pointer items-center gap-3"
        >
          <input
            id={checkboxId}
            type="checkbox"
            checked={item.done}
            onChange={() => onToggle(item)}
            aria-describedby={item.due_at ? dueId : undefined}
            className="size-5 shrink-0 accent-accent"
          />
          {/* Done items are struck through and dimmed, not just recoloured. */}
          <span
            className={`min-w-0 break-words ${item.done ? "text-muted line-through" : ""}`}
          >
            {item.text}
          </span>
        </label>
        {item.due_at && (
          <p
            id={dueId}
            className="-mt-1.5 flex flex-wrap items-center gap-x-2 pb-1 pl-8 text-sm text-muted"
          >
            {overdue && (
              <span className="rounded bg-danger-soft px-1.5 font-semibold text-danger">
                Overdue
              </span>
            )}
            <span>
              Due <LocalDateTime iso={item.due_at} />
            </span>
          </p>
        )}
      </div>
      <button
        ref={triggerRef}
        type="button"
        onClick={start}
        aria-label={`Edit "${item.text}"`}
        className="btn btn-ghost"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDelete(item)}
        aria-label={`Delete "${item.text}"`}
        className="btn btn-ghost text-danger"
      >
        Delete
      </button>
    </li>
  );
}
