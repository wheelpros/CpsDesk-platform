/* What the demo site's account switcher sends. */
import { z } from "zod";

export const switchDemoAccountSchema = z.object({ userId: z.uuid() });
export type SwitchDemoAccount = z.infer<typeof switchDemoAccountSchema>;
