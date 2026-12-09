import type { NotificationType } from "@cpsdesk/contracts";

export type Params = Record<string, string | number>;
export type Sentence = (p: Params, when: string) => string;
export type Sentences = Record<NotificationType, Sentence>;

/** Keeps names and titles in their own direction inside the other language's sentence. */
export const iso = (value: string | number | undefined) => `⁨${value ?? ""}⁩`;
