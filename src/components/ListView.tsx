"use client";

import {
  startTransition,
  useEffect,
  useOptimistic,
  useRef,
  useState,
} from "react";
import { callSafely } from "@/lib/action-failures";
import {
  addItem,
  clearCompleted,
  deleteItem,
  setItemDone,
} from "@/lib/actions/items";
import { isOverdue, withDueAt } from "@/lib/due-dates";
import type { ItemFilter } from "@/lib/item-filter";
import type { ActionState, Item } from "@/lib/types";
import { AddForm } from "./AddForm";
import { ConfirmDialog } from "./ConfirmDialog";
import { DueInput } from "./DueInput";
import { FilterTabs } from "./FilterTabs";
import { ItemRow } from "./ItemRow";
import { ListTitle } from "./ListTitle";
import { OpenCount } from "./OpenCount";

type Change =
  | { type: "toggle"; id: string; done: boolean }
  | { type: "delete"; id: string };

function applyChange(items: Item[], change: Change): Item[] {
  if (change.type === "delete") return items.filter((i) => i.id !== change.id);
  return items.map((i) =>
    i.id === change.id ? { ...i, done: change.done } : i,
  );
}

type ListViewProps = {
  listId: string;
  name: string;
  items: Item[];
  filter: ItemFilter;
  /** Server time of this render, so overdue states match on server and client. */
  now: number;
};

const addItemWithDue = withDueAt(addItem);

/**
 * One list: its heading and open count, the add form, an All / Open / Done
 * filter, then open items and a separate "Done" section. Ticks and deletes
 * show instantly and roll back, with a message, if the server rejects them.
 */
export function ListView({ listId, name, items, filter, now }: ListViewProps) {
  const [shownItems, showChange] = useOptimistic(items, applyChange);
  // A failure message belongs to the items it was shown with: once fresh items
  // arrive from the server, it is stale and hidden.
  const [failure, setFailure] = useState<{ message: string; items: Item[] }>();
  const error = failure?.items === items ? failure.message : undefined;
  const focusAfterRender = useRef<string | null>(null);
  const addInputId = "new-item-text";

  const open = shownItems.filter((item) => !item.done);
  const done = shownItems.filter((item) => item.done);
  const showOpen = filter !== "done";
  const showDone = filter !== "open";

  // A ticked item moves to the other section; keep keyboard focus on it.
  useEffect(() => {
    if (!focusAfterRender.current) return;
    document.getElementById(focusAfterRender.current)?.focus();
    focusAfterRender.current = null;
  }, [shownItems]);

  function run(
    change: Change,
    focusId: string,
    send: () => Promise<ActionState>,
  ) {
    setFailure(undefined);
    focusAfterRender.current = focusId;
    startTransition(async () => {
      showChange(change);
      const result = await callSafely(send);
      if (result.error) setFailure({ message: result.error, items });
    });
  }

  const toggle = (item: Item) =>
    run(
      { type: "toggle", id: item.id, done: !item.done },
      `item-${item.id}`,
      () => setItemDone(item.id, !item.done),
    );

  const remove = (item: Item) =>
    run({ type: "delete", id: item.id }, addInputId, () => deleteItem(item.id));

  const rows = (section: Item[]) =>
    section.map((item) => (
      <ItemRow
        key={item.id}
        item={item}
        overdue={isOverdue(item, now)}
        onToggle={toggle}
        onDelete={remove}
      />
    ));

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <ListTitle listId={listId} name={name} />
        <OpenCount open={open.length} className="text-muted" />
      </header>

      <section className="rounded-xl border border-line bg-surface p-4">
        <AddForm
          id={addInputId}
          label="Add an item"
          placeholder="e.g. Buy milk"
          fieldName="text"
          maxLength={500}
          submitLabel="Add"
          action={addItemWithDue}
          fields={{ listId }}
          extra={<DueInput id="new-item-due" />}
          autoFocus={shownItems.length === 0}
        />
      </section>

      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}

      {shownItems.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
          No items yet. Add your first one above.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterTabs
              listId={listId}
              current={filter}
              counts={{
                all: shownItems.length,
                open: open.length,
                done: done.length,
              }}
            />
            <ConfirmDialog
              trigger="Clear completed"
              triggerLabel={`Clear completed (${done.length})`}
              triggerClassName="btn btn-secondary text-sm"
              title="Clear completed items?"
              description={
                <p>
                  The {done.length} done {done.length === 1 ? "item" : "items"}{" "}
                  in <strong className="text-ink">{name}</strong> will be
                  permanently deleted.
                </p>
              }
              confirmLabel="Clear completed"
              pendingLabel="Clearing…"
              action={clearCompleted}
              fields={{ listId }}
              disabled={done.length === 0}
            />
          </div>

          {showOpen && (
            <section aria-labelledby="open-heading">
              <h2 id="open-heading" className="mb-2 font-semibold">
                To do{" "}
                <span className="font-normal text-muted">({open.length})</span>
              </h2>
              {open.length === 0 ? (
                <p className="text-muted">Nothing left to do. Nice work!</p>
              ) : (
                <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                  {rows(open)}
                </ul>
              )}
            </section>
          )}

          {showDone && filter === "done" && done.length === 0 && (
            <p className="text-muted">No completed items yet.</p>
          )}

          {showDone && done.length > 0 && (
            <section aria-labelledby="done-heading">
              <h2 id="done-heading" className="mb-2 font-semibold">
                Done{" "}
                <span className="font-normal text-muted">({done.length})</span>
              </h2>
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface/60">
                {rows(done)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
