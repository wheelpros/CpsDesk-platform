/* What the API answers about clients, for staff. */
import { z } from "zod";
import { pageOf } from "../shared/paging";

/** A client that was just made: where to find it. */
export const createdClientSchema = z.object({ id: z.uuid() });
export type CreatedClient = z.infer<typeof createdClientSchema>;

/** A row of the clients list. */
export const clientSummarySchema = z.object({
  id: z.uuid(),
  /** The company. */
  name: z.string(),
  ownerName: z.string().nullable(),
  ownerEmail: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type ClientSummary = z.infer<typeof clientSummarySchema>;

export const clientPageSchema = pageOf(clientSummarySchema);
export type ClientPage = z.infer<typeof clientPageSchema>;

/**
 * Someone on a client's account. "invited" has a live invitation and no
 * password yet; "expired" is an invitation that ran out.
 */
export const clientPersonSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  jobTitle: z.string().nullable(),
  isOwner: z.boolean(),
  photoUrl: z.string().nullable(),
  status: z.enum(["active", "invited", "expired"]),
  /** Their invitation email hasn't gone out. */
  emailFailed: z.boolean(),
  /** Only for the Director, once the person has set two-step sign-in up. */
  canResetTwoStep: z.boolean(),
  joinedAt: z.iso.datetime(),
});
export type ClientPerson = z.infer<typeof clientPersonSchema>;

/** Someone who has joined a client's account, as pickers offer them to staff. */
export const clientMemberSchema = clientPersonSchema.pick({
  id: true,
  name: true,
  jobTitle: true,
  isOwner: true,
});
export type ClientMember = z.infer<typeof clientMemberSchema>;

export const clientProfileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  legalName: z.string().nullable(),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  owner: z
    .object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      photoUrl: z.string().nullable(),
    })
    .nullable(),
  /** The owner first, then teammates and invitations in the order they joined. */
  people: z.array(clientPersonSchema),
  /** The viewer's own private note, when they may keep one (clients.edit). */
  note: z.string().nullable(),
});
export type ClientProfile = z.infer<typeof clientProfileSchema>;

export const teamRoleSchema = z.enum(["account_manager", "super_admin", "admin"]);
export type TeamRoleName = z.infer<typeof teamRoleSchema>;

export const clientStaffMemberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: teamRoleSchema,
  /** False once deactivated: still on the team, but they can't sign in or be told anything. */
  active: z.boolean(),
  addedAt: z.iso.datetime(),
});
export type ClientStaffMember = z.infer<typeof clientStaffMemberSchema>;

/**
 * The staff who work on a client, by column. A column the viewer may change
 * lists who they could add to it. A single column holds one person, so adding
 * someone there replaces whoever holds it.
 */
export const clientStaffTeamSchema = z.object({
  columns: z.array(
    z.object({
      role: teamRoleSchema,
      members: z.array(clientStaffMemberSchema),
      editable: z.boolean(),
      single: z.boolean(),
      candidates: z.array(z.object({ id: z.uuid(), name: z.string() })),
    }),
  ),
});
export type ClientStaffTeam = z.infer<typeof clientStaffTeamSchema>;

/** Someone's request for a client account, waiting on staff. */
export const signUpRequestSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  company: z.string(),
  createdAt: z.iso.datetime(),
});
export type SignUpRequest = z.infer<typeof signUpRequestSchema>;

export const signUpRequestPageSchema = pageOf(signUpRequestSchema);
export type SignUpRequestPage = z.infer<typeof signUpRequestPageSchema>;

export const signUpRequestDetailSchema = signUpRequestSchema.extend({
  /** An approved client already uses this company name: maybe a duplicate. */
  companyTaken: z.boolean(),
});
export type SignUpRequestDetail = z.infer<typeof signUpRequestDetailSchema>;

/** Approving a request makes it a client; the reply says which. */
export const approvedSignUpSchema = z.object({ clientId: z.uuid() });
export type ApprovedSignUp = z.infer<typeof approvedSignUpSchema>;
