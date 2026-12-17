import { z } from "zod";
import { capabilities } from "../connected-apps/access";

export const whoamiInput = z.strictObject({});
export const whoamiOutput = z.strictObject({
  agency: z.string().min(1).max(256),
  displayName: z.string().min(1).max(256),
  capabilities,
});
