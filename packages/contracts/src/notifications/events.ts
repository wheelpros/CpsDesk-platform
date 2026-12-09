import { z } from "zod";

/**
 * On the shared live stream: the person's notifications changed. `arrived`
 * is true when a new one came in (the portal plays its sound), false when
 * some were read elsewhere.
 */
export const notificationsEventSchema = z.object({
  type: z.literal("notifications.changed"),
  unread: z.number().int().nonnegative(),
  arrived: z.boolean(),
});
export type NotificationsEvent = z.infer<typeof notificationsEventSchema>;
