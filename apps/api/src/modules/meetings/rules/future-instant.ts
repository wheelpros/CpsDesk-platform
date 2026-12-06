import { timeHasPassed } from "./meeting-errors";

/** A time a person picked, refused once it has passed. */
export function futureInstant(value: string): Date {
  const at = new Date(value);
  if (at <= new Date()) throw timeHasPassed();
  return at;
}
