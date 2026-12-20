import Link from "next/link";
import { isOverdue } from "@/lib/due-dates";
import type { DueItem } from "@/lib/types";
import { LocalDateTime } from "./LocalDateTime";

/** Open items that are overdue or due within 24 hours, soonest first. */
export function DueSoonPanel({
  items,
  now,
}: {
  items: DueItem[];
  now: number;
}) {
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="due-soon-heading"
      className="rounded-xl border border-line bg-surface p-4"
    >
      <h2 id="due-soon-heading" className="font-semibold">
        Due soon{" "}
        <span className="font-normal text-muted">({items.length})</span>
      </h2>
      <p className="text-sm text-muted">
        Open items due in the next 24 hours, and any that are overdue.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {items.map((item) => {
          const overdue = isOverdue({ done: false, due_at: item.due_at }, now);
          return (
            <li key={item.id}>
              <Link
                href={`/lists/${item.list_id}`}
                className={`flex min-h-11 flex-col justify-center py-2 hover:underline ${overdue ? "border-l-4 border-l-danger pl-2" : ""}`}
              >
                <span className="font-medium break-words">{item.text}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  {overdue && (
                    <span className="rounded bg-danger-soft px-1.5 font-semibold text-danger">
                      Overdue
                    </span>
                  )}
                  <span>
                    Due <LocalDateTime iso={item.due_at} />
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="break-words">{item.list_name}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
