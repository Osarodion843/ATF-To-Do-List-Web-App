import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Item } from "@/lib/types";

/** Items in one of the caller's lists, oldest first. RLS hides anyone else's. */
export async function getItems(listId: string): Promise<Item[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .select("id, list_id, text, done, created_at")
    .eq("list_id", listId)
    .order("created_at", { ascending: true })
    .overrideTypes<Item[], { merge: false }>();
  if (error) throw new Error("Could not load the items in this list.");
  return data;
}
