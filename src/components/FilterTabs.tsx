import Link from "next/link";
import { filterHref, ITEM_FILTERS, type ItemFilter } from "@/lib/item-filter";

const LABELS: Record<ItemFilter, string> = {
  all: "All",
  open: "Open",
  done: "Done",
};

type FilterTabsProps = {
  listId: string;
  current: ItemFilter;
  counts: Record<ItemFilter, number>;
};

/** Segmented All / Open / Done control. Each option is a link, so it works without JS. */
export function FilterTabs({ listId, current, counts }: FilterTabsProps) {
  return (
    <nav aria-label="Show items">
      <ul className="inline-flex rounded-lg border border-line bg-surface p-1">
        {ITEM_FILTERS.map((filter) => {
          const active = filter === current;
          return (
            <li key={filter}>
              <Link
                href={filterHref(listId, filter)}
                replace
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-md px-3 text-sm font-medium ${
                  active ? "bg-accent text-on-accent" : "hover:bg-canvas"
                }`}
              >
                {LABELS[filter]}
                <span className={`ml-1 ${active ? "" : "text-muted"}`}>
                  ({counts[filter]})
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
