import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DueItem, Item } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_SOON_LIMIT = 20;

/** Items in one of the caller's lists, oldest first. RLS hides anyone else's. */
export async function getItems(listId: string): Promise<Item[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .select("id, list_id, text, done, due_at, created_at")
    .eq("list_id", listId)
    .order("created_at", { ascending: true })
    .overrideTypes<Item[], { merge: false }>();
  if (error) throw new Error("Could not load the items in this list.");
  return data;
}

/**
 * The caller's open items that are overdue or due within the next 24 hours,
 * soonest first, with the name of the list each belongs to.
 */
export async function getDueSoon(now: number): Promise<DueItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .select("id, text, due_at, list_id, lists(name)")
    .eq("done", false)
    .not("due_at", "is", null)
    .lte("due_at", new Date(now + DAY_MS).toISOString())
    .order("due_at", { ascending: true })
    .limit(DUE_SOON_LIMIT)
    .overrideTypes<
      (Omit<DueItem, "list_name"> & { lists: { name: string } })[],
      { merge: false }
    >();
  if (error) throw new Error("Could not load items that are due soon.");
  return data.map(({ lists, ...item }) => ({ ...item, list_name: lists.name }));
}
