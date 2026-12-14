import { z } from "zod";
import { pilotScope } from "../../oauth/policy";

// A future operation or wider scope must never be inferred from an old approval.
export const pilotConsent = z.strictObject({
  version: z.literal(1),
  approved: z.strictObject({ [pilotScope]: z.tuple([]) }),
});
export type PilotConsent = z.infer<typeof pilotConsent>;
