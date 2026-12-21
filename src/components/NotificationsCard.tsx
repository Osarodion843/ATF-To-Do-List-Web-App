"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { callSafely } from "@/lib/action-failures";
import {
  deletePushSubscription,
  savePushSubscription,
} from "@/lib/actions/push";
import {
  applicationServerKey,
  pushSupport,
  registerServiceWorker,
  type PushSupport,
} from "@/lib/push-client";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

// Support is only known in the browser; null renders nothing on the server.
const noSubscribe = () => () => {};
const serverSupport = (): PushSupport | null => null;

/**
 * Lets the user turn reminder notifications on or off for this device. A
 * reminder then arrives as a notification as well as an email.
 */
export function NotificationsCard() {
  const support = useSyncExternalStore(noSubscribe, pushSupport, serverSupport);
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  useEffect(() => {
    if (support !== "supported" && support !== "denied") return;
    registerServiceWorker()
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => setSubscribed(subscription !== null))
      .catch(() => setSubscribed(false));
  }, [support]);

  if (!PUBLIC_KEY || support === null) return null;

  async function turnOn() {
    setBusy(true);
    setMessage(undefined);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Notifications weren't allowed, so they stay off.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey(PUBLIC_KEY!),
      });
      const result = await callSafely(() =>
        savePushSubscription(subscription.toJSON()),
      );
      if (result.error) {
        await subscription.unsubscribe();
        setMessage(result.error);
        return;
      }
      setSubscribed(true);
      setMessage("Notifications are on for this device.");
    } catch {
      setMessage("This browser couldn't turn notifications on.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setMessage(undefined);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await callSafely(() => deletePushSubscription(subscription.endpoint));
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      setMessage("Notifications are off for this device.");
    } catch {
      setMessage("Couldn't turn notifications off. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="notifications-heading"
      className="rounded-xl border border-line bg-surface p-4"
    >
      <h2 id="notifications-heading" className="font-semibold">
        Notifications on this device
      </h2>
      <p className="mt-1 text-sm text-muted">
        Get a notification a few hours before an item is due, as well as the
        email.
      </p>

      {support === "unsupported" && (
        <p className="mt-3 text-sm">
          This browser can&apos;t show notifications.
        </p>
      )}
      {support === "ios-needs-install" && (
        <p className="mt-3 text-sm">
          On iPhone or iPad, first add this app to your Home Screen: tap{" "}
          <strong>Share</strong>, then <strong>Add to Home Screen</strong>, and
          open it from there.
        </p>
      )}
      {support === "denied" && subscribed !== true && (
        <p className="mt-3 text-sm">
          Notifications are blocked for this site. Allow them in your
          browser&apos;s site settings, then reload this page.
        </p>
      )}

      {(support === "supported" || (support === "denied" && subscribed)) &&
        subscribed !== null && (
          <button
            type="button"
            onClick={subscribed ? turnOff : turnOn}
            disabled={busy}
            className={`btn mt-3 ${subscribed ? "btn-secondary" : "btn-primary"}`}
          >
            {busy
              ? "One moment…"
              : subscribed
                ? "Turn off notifications"
                : "Turn on notifications"}
          </button>
        )}

      <p role="status" className="mt-2 text-sm text-muted empty:hidden">
        {message}
      </p>
    </section>
  );
}
