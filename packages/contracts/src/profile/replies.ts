/* What the API answers about the signed-in person and their team. */
import { z } from "zod";

/** Profile photos are re-encoded by the API; these are what the picker accepts. */
export const PHOTO_ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const myProfileSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  photoUrl: z.string().nullable(),
  /** Clients only: the company they belong to. */
  company: z
    .object({
      name: z.string(),
      website: z.string().nullable(),
      description: z.string().nullable(),
      /** Whether this person owns the account, and so may change the company and the team. */
      isOwner: z.boolean(),
    })
    .nullable(),
});
export type MyProfile = z.infer<typeof myProfileSchema>;

export const myPhotoSchema = z.object({ photoUrl: z.string().nullable() });
export type MyPhoto = z.infer<typeof myPhotoSchema>;

/** A client's team as they see it. Invitations are listed for the owner only. */
export const myTeamSchema = z.object({
  people: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      isOwner: z.boolean(),
      isYou: z.boolean(),
      photoUrl: z.string().nullable(),
      joinedAt: z.iso.datetime(),
    }),
  ),
  invites: z.array(
    z.object({
      id: z.uuid(),
      email: z.string(),
      sentAt: z.iso.datetime(),
      expired: z.boolean(),
    }),
  ),
  /** Teammates plus live invitations. */
  seatsUsed: z.number().int().nonnegative(),
  seatLimit: z.number().int().positive(),
  canManage: z.boolean(),
});
export type MyTeam = z.infer<typeof myTeamSchema>;
