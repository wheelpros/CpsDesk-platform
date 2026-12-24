import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { notificationPreferencesSchema } from "../../notifications/replies";
import { notificationPreferencesInputSchema } from "../../notifications/requests";
import { recordId } from "../paging";

export const notificationReads = {
  get_notification_preferences: "notifications:read",
} as const satisfies Record<string, AccessScope>;
export const notificationChanges = {
  mark_notification_unread: "notification_settings:write",
  set_notification_preferences: "notification_settings:write",
} as const satisfies Record<string, AccessScope>;

export const notificationPreferencesReadInput = z.strictObject({});
export const notificationPreferencesReadOutput = notificationPreferencesSchema;

export const notificationChangeInputs = {
  mark_notification_unread: z.strictObject({ id: recordId }),
  // Categories left out stay as they are.
  set_notification_preferences: notificationPreferencesInputSchema.partial().strict(),
} satisfies Record<keyof typeof notificationChanges, z.ZodObject>;
