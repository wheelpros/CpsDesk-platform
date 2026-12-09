import { z } from "zod";

/** A browser's push subscription, as PushSubscription.toJSON() gives it. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

/** The browser that no longer wants push, by its address. */
export const pushUnsubscribeSchema = pushSubscriptionSchema.pick({ endpoint: true });
export type PushUnsubscribe = z.infer<typeof pushUnsubscribeSchema>;
