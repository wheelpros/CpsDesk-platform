export type FormEvent =
  "needs_review" | "released" | "changed" | "approved" | "returned" | "answered";

export interface FormEventCopy {
  subject: (title: string) => string;
  body: (title: string) => string;
  open: string;
}

export type FormCopy = Record<FormEvent, FormEventCopy>;
