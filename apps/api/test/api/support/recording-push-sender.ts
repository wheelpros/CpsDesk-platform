import { PushSender, type PushResult, type PushTarget } from "../../../src/core/push/push-sender";

/** Keeps every push the API sends; an endpoint marked gone answers as a dropped browser would. */
export class RecordingPushSender extends PushSender {
  readonly publicKey = "test-public-key";
  readonly sent: { endpoint: string; payload: Record<string, unknown> }[] = [];
  readonly gone = new Set<string>();

  async send(target: PushTarget, payload: object): Promise<PushResult> {
    if (this.gone.has(target.endpoint)) return "gone";
    this.sent.push({ endpoint: target.endpoint, payload: payload as Record<string, unknown> });
    return "sent";
  }

  to(endpoint: string) {
    return this.sent.filter((push) => push.endpoint === endpoint);
  }
}
