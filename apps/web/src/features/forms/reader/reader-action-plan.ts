import type { FormActions, FormStatus } from "@cpsdesk/contracts";

export type ReaderActionKey =
  "approve" | "return" | "edit" | "export" | "sendAgain" | "withdraw" | "delete";

export interface ReaderActionPlan {
  main?: ReaderActionKey;
  /** Beside the main one while a reviewer decides. */
  second?: "return";
  /** The rest, Delete last. */
  more: ReaderActionKey[];
}

/** The usual next step for each status, once review is out of the way. */
const NEXT_STEP: Record<FormStatus, ReaderActionKey> = {
  review: "edit",
  returned: "edit",
  with_client: "edit",
  completed: "export",
  withdrawn: "sendAgain",
};

/** Which button leads and which wait under More. Deleting never leads. */
export function readerActionPlan(status: FormStatus, can: FormActions): ReaderActionPlan {
  const allowed: ReaderActionKey[] = [];
  if (can.edit) allowed.push("edit");
  if (status === "completed" && can.readResponse) allowed.push("export");
  if (can.sendAgain) allowed.push("sendAgain");
  if (can.withdraw) allowed.push("withdraw");
  const last: ReaderActionKey[] = can.delete ? ["delete"] : [];
  if (can.review) return { main: "approve", second: "return", more: [...allowed, ...last] };

  const next = NEXT_STEP[status];
  const main = allowed.includes(next) ? next : allowed[0];
  return { main, more: [...allowed.filter((key) => key !== main), ...last] };
}
