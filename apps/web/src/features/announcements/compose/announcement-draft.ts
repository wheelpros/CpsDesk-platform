import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
  type AnnouncementAudience,
  type EditAnnouncement,
  type SendAnnouncement,
} from "@cpsdesk/contracts";

export const COMPOSE_STEPS = ["audience", "message", "review"] as const;
export type ComposeStep = (typeof COMPOSE_STEPS)[number];

/** What it says, the part that can still be changed after sending. */
export type AnnouncementMessage = EditAnnouncement;

export interface AnnouncementDraft extends AnnouncementMessage {
  audience: AnnouncementAudience;
  everyone: boolean;
  recipientIds: string[];
  email: boolean;
  image: File | null;
}

export const EMPTY_DRAFT: AnnouncementDraft = {
  audience: "team",
  everyone: true,
  recipientIds: [],
  title: "",
  body: "",
  eventDate: null,
  email: false,
  image: null,
};

export type DraftErrors = Partial<Record<"recipients" | "title" | "body", string>>;

function lengthError(value: string, max: number): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "required";
  return trimmed.length > max ? "tooLong" : undefined;
}

/** What is missing from the text. The image picker checks the picture itself. */
export function messageErrors({ title, body }: AnnouncementMessage): DraftErrors {
  const errors: DraftErrors = {
    title: lengthError(title, ANNOUNCEMENT_TITLE_MAX_LENGTH),
    body: lengthError(body, ANNOUNCEMENT_BODY_MAX_LENGTH),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, value]) => value));
}

export const trimmedMessage = ({ title, body, eventDate }: AnnouncementMessage) => ({
  title: title.trim(),
  body: body.trim(),
  eventDate,
});

/** What stops a step from moving on, as message keys under announcements.compose.errors. */
export function stepErrors(draft: AnnouncementDraft, step: ComposeStep): DraftErrors {
  if (step === "audience") {
    return !draft.everyone && draft.recipientIds.length === 0 ? { recipients: "pickSomeone" } : {};
  }
  return step === "message" ? messageErrors(draft) : {};
}

export function toRequest(draft: AnnouncementDraft): SendAnnouncement {
  return {
    audience: draft.audience,
    everyone: draft.everyone,
    recipientIds: draft.everyone ? [] : draft.recipientIds,
    ...trimmedMessage(draft),
    email: draft.email,
  };
}
