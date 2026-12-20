/** Which items a list page shows. Lives in the URL as ?filter=open|done. */
export const ITEM_FILTERS = ["all", "open", "done"] as const;
export type ItemFilter = (typeof ITEM_FILTERS)[number];

/** Reads a ?filter= value; anything unknown (or repeated) means "all". */
export function parseItemFilter(value: unknown): ItemFilter {
  return ITEM_FILTERS.find((filter) => filter === value) ?? "all";
}

/** The list page URL for a filter; "all" is the plain URL. */
export function filterHref(listId: string, filter: ItemFilter): string {
  const path = `/lists/${listId}`;
  return filter === "all" ? path : `${path}?filter=${filter}`;
}
