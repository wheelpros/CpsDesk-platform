import { z } from "zod";

/** The server's public key, for the browser to subscribe with; null when push is off. */
export const pushKeySchema = z.object({ publicKey: z.string().nullable() });
export type PushKey = z.infer<typeof pushKeySchema>;
