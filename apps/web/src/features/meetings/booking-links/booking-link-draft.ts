import { BOOKING_WINDOW_DAYS } from "@cpsdesk/contracts";
import { emailField } from "@/features/auth/fields";
import type { Duration } from "../pickers/duration-select";

export type WindowDays = (typeof BOOKING_WINDOW_DAYS)[number];

export interface BookingLinkDraft {
  kind: "client" | "guest";
  client: { id: string; name: string } | null;
  /** Who there gets it; null means the account's owner. */
  member: { id: string; name: string } | null;
  guestName: string;
  guestEmail: string;
  topic: string;
  notes: string;
  duration: Duration;
  windowDays: WindowDays;
}

export const blankDraft: BookingLinkDraft = {
  kind: "client",
  client: null,
  member: null,
  guestName: "",
  guestEmail: "",
  topic: "",
  notes: "",
  duration: 30,
  windowDays: 14,
};

export type BookingLinkErrors = Partial<Record<keyof BookingLinkDraft, string>>;

export function checkDraft(draft: BookingLinkDraft): BookingLinkErrors {
  const errors: BookingLinkErrors = {};
  if (draft.kind === "client" && !draft.client) errors.client = "meetings.form.clientRequired";
  if (draft.kind === "guest") {
    if (!draft.guestName.trim()) errors.guestName = "meetings.form.nameRequired";
    const email = emailField.safeParse(draft.guestEmail);
    if (!email.success) errors.guestEmail = email.error.issues[0]!.message;
  }
  if (!draft.topic.trim()) errors.topic = "meetings.form.topicRequired";
  return errors;
}
