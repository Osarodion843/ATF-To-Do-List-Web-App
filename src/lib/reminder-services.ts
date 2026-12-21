import "server-only";
import { sendEmail } from "@/lib/email";
import { pushConfigured, sendPush, SubscriptionGoneError } from "@/lib/push";
import type {
  PushTarget,
  ReminderItem,
  ReminderServices,
} from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

/** At most this many items per run; the rest wait for the next run. */
const BATCH_LIMIT = 500;

/**
 * The real database, email provider and push service for the reminder job.
 * Uses the service-role client because the job acts for every user at once;
 * it only reads due items and devices, writes reminder_sent_at, and removes
 * devices whose browser has revoked them.
 */
export function createReminderServices(): ReminderServices {
  const admin = createAdminClient();

  return {
    async findDue({ from, to }) {
      const { data, error } = await admin
        .from("items")
        .select("id, text, due_at, user_id, list_id, lists(name)")
        .eq("done", false)
        .is("reminder_sent_at", null)
        .gte("due_at", from)
        .lte("due_at", to)
        .order("due_at", { ascending: true })
        .limit(BATCH_LIMIT)
        .overrideTypes<
          (Omit<ReminderItem, "list_name"> & { lists: { name: string } })[],
          { merge: false }
        >();
      if (error) throw new Error(`Could not load due items: ${error.message}`);
      return data.map(({ lists, ...item }) => ({
        ...item,
        list_name: lists.name,
      }));
    },

    async emailFor(userId) {
      const { data, error } = await admin.auth.admin.getUserById(userId);
      if (error) throw new Error(`Could not look up a user: ${error.message}`);
      return data.user?.email ?? null;
    },

    send: sendEmail,

    async devicesFor(userId) {
      if (!pushConfigured()) return [];
      const { data, error } = await admin
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("user_id", userId)
        .overrideTypes<PushTarget[], { merge: false }>();
      if (error) throw new Error(`Could not load devices: ${error.message}`);
      return data;
    },

    async push(target, notification) {
      try {
        await sendPush(target, notification);
        return "delivered";
      } catch (error) {
        if (error instanceof SubscriptionGoneError) return "gone";
        throw error;
      }
    },

    async removeDevice(endpoint) {
      const { error } = await admin
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", endpoint);
      if (error) throw new Error(`Could not remove a device: ${error.message}`);
    },

    async markSent(itemIds, sentAt) {
      // Only items still unreminded, in case another run got there first.
      const { error } = await admin
        .from("items")
        .update({ reminder_sent_at: sentAt })
        .in("id", itemIds)
        .is("reminder_sent_at", null);
      if (error) throw new Error(`Could not mark reminders: ${error.message}`);
    },
  };
}
