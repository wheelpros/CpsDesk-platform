import { setTimeout as delay } from "node:timers/promises";

const EVEN_ANSWER_MS = 300;

/**
 * Answers no sooner than a fixed time, so how long a public form takes doesn't
 * show whether the address already has an account.
 */
export async function evenAnswer<T>(work: Promise<T>): Promise<T> {
  const [result] = await Promise.all([work, delay(EVEN_ANSWER_MS)]);
  return result;
}
