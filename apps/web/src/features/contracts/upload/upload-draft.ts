import type { Locale, UploadContract } from "@cpsdesk/contracts";
import type { ChosenClient } from "../form/draft/contract-form-context";

/** The upload form as it is filled in. */
export interface UploadDraft {
  source: UploadContract["source"];
  client: ChosenClient | null;
  title: string;
  startsOn: string | null;
  endsOn: string | null;
  file: File | null;
}

export const emptyUpload = (client: ChosenClient | null): UploadDraft => ({
  source: "pdf",
  client,
  title: "",
  startsOn: null,
  endsOn: null,
  file: null,
});

type UploadGap = "client" | "title" | "startsOn" | "endsOn" | "file";

/** What still has to be filled in, the end date also when it isn't after the start. */
export function uploadGaps({ client, title, startsOn, endsOn, file }: UploadDraft): UploadGap[] {
  const isBackwards = Boolean(startsOn && endsOn && endsOn <= startsOn);
  const gaps: [UploadGap, boolean][] = [
    ["client", !client],
    ["title", !title.trim()],
    ["startsOn", !startsOn],
    ["endsOn", !endsOn || isBackwards],
    ["file", !file],
  ];
  return gaps.filter(([, isGap]) => isGap).map(([gap]) => gap);
}

/** What the API is sent; null while something is missing. */
export function toUpload(draft: UploadDraft, language: Locale): [UploadContract, File] | null {
  const { source, client, title, startsOn, endsOn, file } = draft;
  if (uploadGaps(draft).length || !client || !startsOn || !endsOn || !file) return null;
  return [
    { source, clientId: client.id, title: title.trim(), type: "other", language, startsOn, endsOn },
    file,
  ];
}
