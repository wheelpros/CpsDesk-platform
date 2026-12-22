/* The browsers a person is signed in on, for their Profile page. */
import { z } from "zod";
import { pageOf, pageQuerySchema } from "../shared/paging";

export const devicePageQuerySchema = pageQuerySchema.pick({ page: true });
export type DevicePageQuery = z.infer<typeof devicePageQuerySchema>;

export const signedInDeviceSchema = z.object({
  id: z.uuid(),
  /** "Chrome" and "Windows"; null when the browser didn't say. */
  browser: z.string().nullable(),
  system: z.string().nullable(),
  signedInAt: z.iso.datetime(),
  lastSeenAt: z.iso.datetime(),
  /** The browser asking. */
  isCurrent: z.boolean(),
  /** Apps connected through this sign-in, which signing it out disconnects. */
  connectedApps: z.number().int().nonnegative(),
});
export type SignedInDevice = z.infer<typeof signedInDeviceSchema>;

export const signedInDevicePageSchema = pageOf(signedInDeviceSchema);
export type SignedInDevicePage = z.infer<typeof signedInDevicePageSchema>;
