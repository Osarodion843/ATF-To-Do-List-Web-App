"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { pushSubscriptionSchema } from "@/lib/validation";

const FAILED = "Could not update notifications. Please try again.";

/** Saves this browser's push subscription for the signed-in user. */
export async function savePushSubscription(
  subscription: unknown,
): Promise<ActionState> {
  await requireUser();
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { error: FAILED };
  const { endpoint, keys } = parsed.data;

  // A browser has one subscription. If another account turned notifications
  // on in this browser before, it no longer uses it: hand it over. Only this
  // browser holds the endpoint, so presenting it proves the device is ours.
  const admin = createAdminClient();
  await admin.from("push_subscriptions").delete().eq("endpoint", endpoint);

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ endpoint, p256dh: keys.p256dh, auth: keys.auth });
  return error ? { error: FAILED } : { ok: true };
}

/** Removes one of the signed-in user's subscriptions (RLS limits it to theirs). */
export async function deletePushSubscription(
  endpoint: unknown,
): Promise<ActionState> {
  await requireUser();
  const parsed = z
    .url({ protocol: /^https$/ })
    .max(1000)
    .safeParse(endpoint);
  if (!parsed.success) return { error: FAILED };

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", parsed.data);
  return error ? { error: FAILED } : { ok: true };
}
