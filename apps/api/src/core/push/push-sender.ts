import webpush from "web-push";

/** A browser's push address and keys, as it subscribed. */
export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
  /** A mailto: or https: address the push services can reach the sender at. */
  subject: string;
}

/** "gone": the browser has dropped the subscription, so it should be forgotten. */
export type PushResult = "sent" | "gone";

/** How long a push service keeps trying a browser that is offline. */
const TTL_SECONDS = 24 * 60 * 60;

export abstract class PushSender {
  /** For browsers to subscribe with; null when push is off. */
  abstract readonly publicKey: string | null;
  abstract send(target: PushTarget, payload: object): Promise<PushResult>;
}

/** Web Push with the server's VAPID keys. */
export class WebPushSender extends PushSender {
  readonly publicKey: string;

  constructor(private readonly keys: VapidKeys) {
    super();
    this.publicKey = keys.publicKey;
  }

  async send(target: PushTarget, payload: object): Promise<PushResult> {
    try {
      await webpush.sendNotification(
        { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
        JSON.stringify(payload),
        { vapidDetails: this.keys, TTL: TTL_SECONDS },
      );
      return "sent";
    } catch (error) {
      if (error instanceof webpush.WebPushError && [404, 410].includes(error.statusCode)) {
        return "gone";
      }
      throw error;
    }
  }
}

/** No VAPID keys configured: browsers aren't offered push, and nothing is sent. */
export class NoPushSender extends PushSender {
  readonly publicKey = null;
  async send(): Promise<PushResult> {
    return "sent";
  }
}
