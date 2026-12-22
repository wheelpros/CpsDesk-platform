/* What the API answers about the signed-in person, their company and their team. */
import { z } from "zod";

/** Profile photos and company logos are re-encoded by the API; these are what the picker accepts. */
export const PHOTO_ACCEPT = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const myProfileSchema = z.object({
  name: z.string(),
  email: z.string(),
  photoUrl: z.string().nullable(),
  /** Clients only: the company they belong to. */
  company: z
    .object({
      name: z.string(),
      /** What they do there. */
      jobTitle: z.string().nullable(),
      /** Whether this person owns the account, and so has the company and the team in Settings. */
      isOwner: z.boolean(),
    })
    .nullable(),
});
export type MyProfile = z.infer<typeof myProfileSchema>;

export const myPhotoSchema = z.object({ photoUrl: z.string().nullable() });
export type MyPhoto = z.infer<typeof myPhotoSchema>;

/** A client's company as its owner sees it in Settings. */
export const myCompanySchema = z.object({
  name: z.string(),
  legalName: z.string().nullable(),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
});
export type MyCompany = z.infer<typeof myCompanySchema>;

/** A client's team as its owner sees it in Settings. */
export const myTeamSchema = z.object({
  people: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      jobTitle: z.string().nullable(),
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
      jobTitle: z.string().nullable(),
      sentAt: z.iso.datetime(),
      emailFailed: z.boolean(),
      expired: z.boolean(),
    }),
  ),
  /** Teammates plus live invitations. */
  seatsUsed: z.number().int().nonnegative(),
  seatLimit: z.number().int().positive(),
});
export type MyTeam = z.infer<typeof myTeamSchema>;
