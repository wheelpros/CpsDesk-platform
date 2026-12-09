import { z } from "zod";
import { pageOf } from "../shared/paging";
import { NOTIFICATION_CATEGORIES } from "./categories";
import { NOTIFICATION_TARGETS, NOTIFICATION_TYPES } from "./catalogue";

/**
 * One notification as its reader gets it: what happened and the values its
 * sentence needs. `count` is how many events a merged row stands for;
 * `gone` means its target was deleted, so it no longer links anywhere.
 */
export const notificationSchema = z.object({
  id: z.uuid(),
  type: z.enum(NOTIFICATION_TYPES),
  category: z.enum(NOTIFICATION_CATEGORIES),
  target: z.object({ type: z.enum(NOTIFICATION_TARGETS), id: z.uuid() }),
  params: z.record(z.string(), z.union([z.string(), z.number()])),
  count: z.number().int().positive(),
  read: z.boolean(),
  gone: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});
export type NotificationItem = z.infer<typeof notificationSchema>;

export const notificationPageSchema = pageOf(notificationSchema).extend({
  unread: z.number().int().nonnegative(),
});
export type NotificationPage = z.infer<typeof notificationPageSchema>;

export const unreadCountSchema = z.object({ unread: z.number().int().nonnegative() });
export type UnreadCount = z.infer<typeof unreadCountSchema>;

export const notificationPreferencesSchema = z.object({
  categories: z.array(
    z.object({
      category: z.enum(NOTIFICATION_CATEGORIES),
      email: z.boolean(),
      push: z.boolean(),
    }),
  ),
  sound: z.boolean(),
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
