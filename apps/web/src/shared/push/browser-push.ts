import type { PushSubscriptionInput } from "@cpsdesk/contracts";

const WORKER_URL = "/push-sw.js";

/** Push needs a service worker, the Push API and notifications; some browsers have none. */
export const pushSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** The server's VAPID key as the Push API takes it: URL-safe base64 to bytes. */
export function keyBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return (
    (await navigator.serviceWorker.getRegistration(WORKER_URL)) ??
    navigator.serviceWorker.register(WORKER_URL)
  );
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  const existing = await navigator.serviceWorker.getRegistration(WORKER_URL);
  return existing ? existing.pushManager.getSubscription() : null;
}

/** Asks the browser (and the person, the first time) for a subscription. */
export async function subscribeBrowser(publicKey: string): Promise<PushSubscriptionInput> {
  const worker = await registration();
  const subscription =
    (await worker.pushManager.getSubscription()) ??
    (await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    }));
  return subscription.toJSON() as PushSubscriptionInput;
}

/**
 * Signing out stops this browser's notifications: the push service then
 * reports it gone, and the API forgets it on the next message.
 */
export async function stopPushInThisBrowser(): Promise<void> {
  if (!pushSupported()) return;
  try {
    await (await currentSubscription())?.unsubscribe();
  } catch {
    // Nothing to stop, or the browser refused: the next push fails and is forgotten.
  }
}
