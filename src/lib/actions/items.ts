"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dueAtSchema, itemTextSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const ITEM_GONE = "That item no longer exists.";
const LIST_GONE = "That list no longer exists.";
const PERMISSION_DENIED = "42501"; // Postgres code for an RLS rejection
const uuid = z.uuid();

// Owners come from the session, never the form. RLS also checks that an item
// can only be added to a list its owner owns.

/** Reads the optional due date the browser converted to UTC ("" = none). */
function readDueAt(formData: FormData) {
  return dueAtSchema.safeParse(String(formData.get("dueAt") ?? ""));
}

/** Refreshes the lists page and every list page, so open counts stay right. */
function refreshLists() {
  revalidatePath("/lists", "layout");
}

export async function addItem(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const listId = uuid.safeParse(formData.get("listId"));
  const raw = String(formData.get("text") ?? "");
  const text = itemTextSchema.safeParse(raw);
  const dueAt = readDueAt(formData);
  if (!listId.success) return { error: LIST_GONE, value: raw };
  if (!text.success)
    return { error: text.error.issues[0]?.message, value: raw };
  if (!dueAt.success)
    return { error: dueAt.error.issues[0]?.message, value: raw };

  const supabase = await createClient();
  const { error } = await supabase
    .from("items")
    .insert({ list_id: listId.data, text: text.data, due_at: dueAt.data });
  if (error) {
    const message =
      error.code === PERMISSION_DENIED ? LIST_GONE : GENERIC_ERROR;
    return { error: message, value: raw };
  }

  refreshLists();
  return { ok: true };
}

export async function editItem(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const id = uuid.safeParse(formData.get("id"));
  const raw = String(formData.get("text") ?? "");
  const text = itemTextSchema.safeParse(raw);
  const dueAt = readDueAt(formData);
  if (!id.success) return { error: ITEM_GONE, value: raw };
  if (!text.success)
    return { error: text.error.issues[0]?.message, value: raw };
  if (!dueAt.success)
    return { error: dueAt.error.issues[0]?.message, value: raw };

  // Changing or clearing the due date also resets its reminder (DB trigger).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ text: text.data, due_at: dueAt.data })
    .eq("id", id.data)
    .select("id");
  if (error) return { error: GENERIC_ERROR, value: raw };
  if (data.length === 0) return { error: ITEM_GONE, value: raw };

  refreshLists();
  return { ok: true };
}

export async function setItemDone(
  itemId: string,
  done: boolean,
): Promise<ActionState> {
  await requireUser();
  const id = uuid.safeParse(itemId);
  if (!id.success || typeof done !== "boolean") return { error: ITEM_GONE };

  // completed_at is set and cleared by a database trigger.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ done })
    .eq("id", id.data)
    .select("id");
  if (error) return { error: GENERIC_ERROR };
  if (data.length === 0) return { error: ITEM_GONE };

  refreshLists();
  return { ok: true };
}

export async function deleteItem(itemId: string): Promise<ActionState> {
  await requireUser();
  const id = uuid.safeParse(itemId);
  if (!id.success) return { error: ITEM_GONE };

  const supabase = await createClient();
  const { error } = await supabase.from("items").delete().eq("id", id.data);
  if (error) return { error: GENERIC_ERROR };

  refreshLists();
  return { ok: true };
}

/** Deletes every done item in one of the caller's lists. */
export async function clearCompleted(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const listId = uuid.safeParse(formData.get("listId"));
  if (!listId.success) return { error: LIST_GONE };

  const supabase = await createClient();
  const { error } = await supabase
    .from("items")
    .delete()
    .eq("list_id", listId.data)
    .eq("done", true);
  if (error) return { error: GENERIC_ERROR };

  refreshLists();
  return { ok: true };
}
