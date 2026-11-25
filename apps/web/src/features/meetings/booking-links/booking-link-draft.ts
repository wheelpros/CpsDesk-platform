import { BOOKING_WINDOW_DAYS } from "@cpsdesk/contracts";
import { emailField } from "@/features/auth/fields";
import type { Duration } from "../pickers/duration-select";

export type WindowDays = (typeof BOOKING_WINDOW_DAYS)[number];

export interface Draft {
  kind: "client" | "guest";
  client: { id: string; name: string } | null;
  guestName: string;
  guestEmail: string;
  topic: string;
  notes: string;
  duration: Duration;
  windowDays: WindowDays;
}

export const blank: Draft = {
  kind: "client",
  client: null,
  guestName: "",
  guestEmail: "",
  topic: "",
  notes: "",
  duration: 30,
  windowDays: 14,
};

export type Errors = Partial<Record<keyof Draft, string>>;

export function check(draft: Draft): Errors {
  const errors: Errors = {};
  if (draft.kind === "client" && !draft.client) errors.client = "meetings.form.clientRequired";
  if (draft.kind === "guest") {
    if (!draft.guestName.trim()) errors.guestName = "meetings.form.nameRequired";
    const email = emailField.safeParse(draft.guestEmail);
    if (!email.success) errors.guestEmail = email.error.issues[0]!.message;
  }
  if (!draft.topic.trim()) errors.topic = "meetings.form.topicRequired";
  return errors;
}
