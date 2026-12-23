import type { FormActions, FormStatus } from "@cpsdesk/contracts";

export type FormActionKey = "edit" | "export" | "sendAgain" | "withdraw" | "delete";
export type ReaderActionKey = "approve" | "return" | FormActionKey;

export interface ReaderActionPlan {
  main?: ReaderActionKey;
  /** Beside the main one while a reviewer decides. */
  second?: "return";
  /** The rest, Delete last. */
  more: ReaderActionKey[];
}

/** The usual next step for each status, once review is out of the way. */
const NEXT_STEP: Record<FormStatus, FormActionKey> = {
  review: "edit",
  returned: "edit",
  with_client: "edit",
  completed: "export",
  withdrawn: "sendAgain",
};

/** What a form's own menu holds besides opening it, Delete last. Deciding on it needs reading it first. */
export function menuActions(status: FormStatus, can: FormActions): FormActionKey[] {
  const allowed: FormActionKey[] = [];
  if (can.edit) allowed.push("edit");
  if (status === "completed" && can.readResponse) allowed.push("export");
  if (can.sendAgain) allowed.push("sendAgain");
  if (can.withdraw) allowed.push("withdraw");
  if (can.delete) allowed.push("delete");
  return allowed;
}

/** Which button leads and which come after it. Deleting never leads. */
export function readerActionPlan(status: FormStatus, can: FormActions): ReaderActionPlan {
  const allowed = menuActions(status, can);
  if (can.review) return { main: "approve", second: "return", more: allowed };

  const next = NEXT_STEP[status];
  const main = allowed.includes(next) ? next : allowed.find((key) => key !== "delete");
  return { main, more: allowed.filter((key) => key !== main) };
}
