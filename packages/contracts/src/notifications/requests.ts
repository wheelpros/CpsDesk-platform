import { z } from "zod";
import { NOTIFICATION_CATEGORIES } from "./categories";

/** The page: all or unread, one category or every one. A malformed filter is no filter. */
export const notificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  status: z.enum(["all", "unread"]).catch("all"),
  category: z.enum(NOTIFICATION_CATEGORIES).optional().catch(undefined),
});
export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;

/** Mark all as read, in one category when the page is filtered to it. */
export const readAllSchema = z.object({
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
});
export type ReadAll = z.infer<typeof readAllSchema>;

const categoryChannelsSchema = z.object({
  category: z.enum(NOTIFICATION_CATEGORIES),
  email: z.boolean(),
  push: z.boolean(),
});

export const notificationPreferencesInputSchema = z.object({
  categories: z
    .array(categoryChannelsSchema)
    .max(NOTIFICATION_CATEGORIES.length)
    .refine((items) => new Set(items.map((i) => i.category)).size === items.length, {
      message: "Each category once",
    }),
  sound: z.boolean(),
});
export type NotificationPreferencesInput = z.infer<typeof notificationPreferencesInputSchema>;
