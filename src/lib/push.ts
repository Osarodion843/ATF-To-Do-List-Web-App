import "server-only";
import webpush, { WebPushError } from "web-push";

export type StoredSubscription = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export type PushPayload = {
  title: string;
  body: string;
  /** Page to open when the notification is tapped (same site only). */
  url: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
};

/** Reminders are useless once a day old; push services drop them after that. */
const TTL_SECONDS = 24 * 60 * 60;

/** True when push keys are configured for this deployment. */
export function pushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY,
  );
}

/** Thrown when the browser has revoked the subscription, so it can be deleted. */
export class SubscriptionGoneError extends Error {}

/** Sends one push notification. Throws on failure. */
export async function sendPush(
  subscription: StoredSubscription,
  payload: PushPayload,
): Promise<void> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("Push keys are not set.");

  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload),
      {
        TTL: TTL_SECONDS,
        urgency: "high",
        // Push services may contact this address about the sender.
        vapidDetails: {
          subject:
            process.env.VAPID_SUBJECT ||
            "https://atf-to-do-list-web-app.vercel.app",
          publicKey,
          privateKey,
        },
      },
    );
  } catch (error) {
    // 404 / 410: the user turned notifications off or the browser dropped it.
    if (
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    ) {
      throw new SubscriptionGoneError("Push subscription is no longer valid.");
    }
    throw error;
  }
}
