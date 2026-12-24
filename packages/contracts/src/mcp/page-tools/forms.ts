import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { recordId } from "../paging";

export const formChanges = {
  withdraw_form: "form_withdrawal:write",
} as const satisfies Record<string, AccessScope>;

export const formChangeInputs = {
  withdraw_form: z.strictObject({ id: recordId }),
} satisfies Record<keyof typeof formChanges, z.ZodObject>;
