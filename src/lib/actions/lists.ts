"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { listNameSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const NOT_FOUND = "That list no longer exists.";
const listId = z.uuid();

// The owner is never read from the form: the database fills user_id from the
// session (auth.uid()) and Row Level Security rejects anyone else's rows.

export async function createList(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const raw = String(formData.get("name") ?? "");
  const name = listNameSchema.safeParse(raw);
  if (!name.success) {
    return { error: name.error.issues[0]?.message, value: raw };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("lists").insert({ name: name.data });
  if (error) return { error: GENERIC_ERROR, value: raw };

  revalidatePath("/lists");
  return { ok: true };
}

export async function renameList(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const id = listId.safeParse(formData.get("id"));
  const raw = String(formData.get("name") ?? "");
  const name = listNameSchema.safeParse(raw);
  if (!id.success) return { error: NOT_FOUND, value: raw };
  if (!name.success) {
    return { error: name.error.issues[0]?.message, value: raw };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .update({ name: name.data })
    .eq("id", id.data)
    .select("id");
  if (error) return { error: GENERIC_ERROR, value: raw };
  if (data.length === 0) return { error: NOT_FOUND, value: raw };

  revalidatePath("/lists");
  revalidatePath(`/lists/${id.data}`);
  return { ok: true };
}

export async function deleteList(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const id = listId.safeParse(formData.get("id"));
  if (!id.success) return { error: NOT_FOUND };

  // Items are removed with the list (ON DELETE CASCADE).
  const supabase = await createClient();
  const { error } = await supabase.from("lists").delete().eq("id", id.data);
  if (error) return { error: GENERIC_ERROR };

  revalidatePath("/lists");
  return { ok: true };
}
