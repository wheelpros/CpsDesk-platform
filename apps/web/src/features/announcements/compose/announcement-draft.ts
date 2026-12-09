import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
  type AnnouncementAudience,
  type SendAnnouncement,
} from "@cpsdesk/contracts";

export const COMPOSE_STEPS = ["audience", "message", "review"] as const;
export type ComposeStep = (typeof COMPOSE_STEPS)[number];

export interface AnnouncementDraft {
  audience: AnnouncementAudience;
  everyone: boolean;
  recipientIds: string[];
  title: string;
  body: string;
  eventDate: string | null;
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

/** What stops a step from moving on, as message keys under announcements.compose.errors. The image picker checks the picture itself. */
export function stepErrors(draft: AnnouncementDraft, step: ComposeStep): DraftErrors {
  if (step === "audience") {
    return !draft.everyone && draft.recipientIds.length === 0 ? { recipients: "pickSomeone" } : {};
  }
  if (step === "message") {
    const errors: DraftErrors = {
      title: lengthError(draft.title, ANNOUNCEMENT_TITLE_MAX_LENGTH),
      body: lengthError(draft.body, ANNOUNCEMENT_BODY_MAX_LENGTH),
    };
    return Object.fromEntries(Object.entries(errors).filter(([, value]) => value));
  }
  return {};
}

export function toRequest(draft: AnnouncementDraft): SendAnnouncement {
  return {
    audience: draft.audience,
    everyone: draft.everyone,
    recipientIds: draft.everyone ? [] : draft.recipientIds,
    title: draft.title.trim(),
    body: draft.body.trim(),
    eventDate: draft.eventDate,
    email: draft.email,
  };
}
