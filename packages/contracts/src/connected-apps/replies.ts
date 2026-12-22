import { z } from "zod";
import { pageOf } from "../shared/paging";
import { accessScopes, capabilities } from "./access";

const count = z.number().int().nonnegative();

const connection = z.strictObject({
  id: z.uuid(),
  applicationId: z.string(),
  applicationName: z.string(),
  capabilities,
  lastUsedAt: z.iso.datetime().nullable().optional(),
  connectedAt: z.iso.datetime(),
  /** When it stops working. A past date means the person has to connect the app again. */
  expiresAt: z.iso.datetime(),
});

/** `enabled` is false while the Director lets staff connect nothing. */
export const connectionPage = pageOf(connection).extend({ enabled: z.boolean() });
export type ConnectionPage = z.infer<typeof connectionPage>;

export const staffConnectionPage = pageOf(
  connection.extend({ person: z.strictObject({ id: z.uuid(), name: z.string() }) }),
);
export type StaffConnectionPage = z.infer<typeof staffConnectionPage>;

export const connectionPolicy = z.strictObject({
  revision: count,
  staffEnabled: z.boolean(),
  clientsEnabled: z.boolean().optional(),
  /** Access this release can offer, for the Director to choose from. */
  available: accessScopes,
  applications: z.array(
    z.strictObject({
      id: z.string(),
      name: z.string(),
      access: accessScopes,
      allowed: z.boolean(),
      directory: z
        .strictObject({
          id: z.string(),
          mode: z.enum(["shared", "directOnly", "directoryOnly", "different"]),
        })
        .optional(),
      connections: count,
    }),
  ),
  /** People with a live connection, for the filter and the per-person disconnect. */
  people: z.array(z.strictObject({ id: z.uuid(), name: z.string(), connections: count })),
  connections: count,
});
export type ConnectionPolicy = z.infer<typeof connectionPolicy>;

export const disconnected = z.strictObject({ disconnected: count, revision: count });
export type Disconnected = z.infer<typeof disconnected>;

export const savedConnectionPolicy = z.strictObject({
  policy: connectionPolicy,
  disconnected: count,
});
export type SavedConnectionPolicy = z.infer<typeof savedConnectionPolicy>;

/** Stored hosted-client state only. Policy and live authorization remain separate. */
export const registrationStatus = z.strictObject({
  enabled: z.boolean(),
  applications: z.array(
    z.strictObject({
      applicationId: z.string(),
      status: z.enum(["unregistered", "active", "suspended", "revoked", "invalid"]),
    }),
  ),
});
export type RegistrationStatus = z.infer<typeof registrationStatus>;
