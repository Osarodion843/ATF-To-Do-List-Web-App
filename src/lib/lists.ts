import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ListSummary } from "@/lib/types";

const SUMMARY_COLUMNS = "id, name, created_at, open_count, total_count";

/** The signed-in user's lists, newest first. RLS limits rows to the caller. */
export async function getListSummaries(): Promise<ListSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_summaries")
    .select(SUMMARY_COLUMNS)
    .order("created_at", { ascending: false })
    .overrideTypes<ListSummary[], { merge: false }>();
  if (error) throw new Error("Could not load your lists.");
  return data;
}

/** One of the caller's lists, or null if it does not exist or is not theirs. */
export async function getListSummary(id: string): Promise<ListSummary | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_summaries")
    .select(SUMMARY_COLUMNS)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<ListSummary, { merge: false }>();
  if (error) throw new Error("Could not load this list.");
  return data;
}
