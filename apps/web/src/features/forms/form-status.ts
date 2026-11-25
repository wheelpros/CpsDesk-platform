import type { FormStatus } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";

type Pill = "success" | "warn" | "danger" | "neutral";

export const STATUS_PILL: Record<FormStatus, Pill> = {
  review: "warn",
  with_client: "neutral",
  returned: "danger",
  completed: "success",
  withdrawn: "neutral",
};

/** A heading over forms in this status: what a reviewer calls "To review" others call "In review". */
export function statusHeading(status: FormStatus, reviews: boolean, t: TFunction): string {
  return t(`forms.heading.${status === "review" && reviews ? "to_review" : status}`);
}
