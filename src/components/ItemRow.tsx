"use client";

import { editItem } from "@/lib/actions/items";
import type { Item } from "@/lib/types";
import { InlineTextForm } from "./InlineTextForm";
import { useInlineEdit } from "./useInlineEdit";

type ItemRowProps = {
  item: Item;
  onToggle: (item: Item) => void;
  onDelete: (item: Item) => void;
};

export function ItemRow({ item, onToggle, onDelete }: ItemRowProps) {
  const { editing, triggerRef, start, stop } = useInlineEdit();
  const checkboxId = `item-${item.id}`;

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
          action={editItem}
          onDone={stop}
        />
      </li>
    );
  }

  return (
    <li className="flex items-center gap-1 py-1 pr-1 pl-3">
      <label
        htmlFor={checkboxId}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={item.done}
          onChange={() => onToggle(item)}
          className="size-5 shrink-0 accent-accent"
        />
        {/* Done items are struck through and dimmed, not just recoloured. */}
        <span
          className={`min-w-0 break-words ${item.done ? "text-muted line-through" : ""}`}
        >
          {item.text}
        </span>
      </label>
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
