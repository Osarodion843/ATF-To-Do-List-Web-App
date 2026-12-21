/** Browser-side helpers for push notifications. */

export type PushSupport =
  "supported" | "denied" | "ios-needs-install" | "unsupported";

function isIOS(): boolean {
  const iPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || iPadOS;
}

function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** What this browser can do, right now. Browser only. */
export function pushSupport(): PushSupport {
  // iPhones and iPads only allow push for apps added to the Home Screen.
  if (isIOS() && !isInstalled()) return "ios-needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission === "denied" ? "denied" : "supported";
}

export function registerServiceWorker() {
  return navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
}

/** The VAPID public key in the binary form PushManager.subscribe expects. */
export function applicationServerKey(
  base64Url: string,
): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/**
 * Stops this browser receiving pushes (used on log out, so a shared device
 * stops showing the previous user's reminders). The server deletes the stored
 * subscription the next time a push to it is rejected.
 */
export async function unsubscribeThisDevice(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
}
