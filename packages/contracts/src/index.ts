/*
 * One definition of every request and reply, shared by the web app, the API
 * and (later) the AI server. The API validates input with these schemas and
 * the web app types its calls with them.
 */
import { z } from "zod";

export const localeSchema = z.enum(["ar", "en"]);
export type Locale = z.infer<typeof localeSchema>;

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/)
  .transform((value) => value.toLowerCase());

/** Logo URLs carry a content hash, so a new logo shows at once and an old one caches forever. */
export const agencyBrandSchema = z.object({
  /** #rrggbb, or null for the default theme. */
  color: hexColorSchema.nullable(),
  logoUrl: z.string().nullable(),
  /** For dark backgrounds. Null means the light logo is used there too. */
  logoDarkUrl: z.string().nullable(),
});
export type AgencyBrand = z.infer<typeof agencyBrandSchema>;

/** The agency the current host name belongs to: what the shell needs to brand itself. */
export const agencySchema = z.object({
  id: z.uuid(),
  subdomain: z.string(),
  name: z.string(),
  nameAr: z.string().nullable(),
  defaultLocale: localeSchema,
  /** How people can sign in on this agency's page. */
  signInMethods: z.array(z.enum(["password", "google"])),
  brand: agencyBrandSchema,
});
export type Agency = z.infer<typeof agencySchema>;

export const clientAccountSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
});
export type ClientAccount = z.infer<typeof clientAccountSchema>;

export const createClientAccountSchema = z.object({
  name: z.string().trim().min(1).max(200),
});
export type CreateClientAccount = z.infer<typeof createClientAccountSchema>;

export const listOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item) });

/** Lists that page show ten rows at a time, as the original portal did. */
export const PAGE_SIZE = 10;

/** ?page=&search= on a paged list. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  search: z.string().trim().max(150).optional(),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  });

/* Clients (staff side) */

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
  isOwner: z.boolean(),
  status: z.enum(["active", "invited", "expired"]),
  joinedAt: z.iso.datetime(),
});
export type ClientPerson = z.infer<typeof clientPersonSchema>;

export const clientProfileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  owner: z
    .object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      phone: z.string().nullable(),
      whatsapp: z.string().nullable(),
    })
    .nullable(),
  /** The owner first, then teammates and invitations in the order they joined. */
  people: z.array(clientPersonSchema),
  /** The viewer's own private note, when they may keep one (clients.edit). */
  note: z.string().nullable(),
});
export type ClientProfile = z.infer<typeof clientProfileSchema>;

/** Empty means "none": a cleared field is stored as null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

export const phoneSchema = optionalText(40).refine(
  (value) => value === null || /^\+?[0-9][0-9 ()./-]{2,38}$/.test(value),
  "Use digits, spaces and + ( ) - only",
);

/** wa.me needs the country code, so the number must start with one. */
export const whatsappSchema = optionalText(40).refine(
  (value) => value === null || /^\+[1-9][0-9 ()-]{5,38}$/.test(value),
  "Start with the country code, like +44",
);

/** https:// is added when it's left off. Only web links are kept. */
export const websiteSchema = optionalText(300)
  .transform((value) => (value && !/^[a-z][a-z0-9+.-]*:/i.test(value) ? `https://${value}` : value))
  .refine(
    (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
    "Enter a web address, like example.com",
  );

export const COMPANY_NAME_MAX_LENGTH = 150;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const CLIENT_NOTE_MAX_LENGTH = 5000;

/** Staff editing the details on a client's profile. Name and email stay the client's own. */
export const updateClientDetailsSchema = z.object({
  company: z.string().trim().min(1).max(COMPANY_NAME_MAX_LENGTH),
  phone: phoneSchema,
  whatsapp: whatsappSchema,
  website: websiteSchema,
  description: optionalText(DESCRIPTION_MAX_LENGTH),
});
export type UpdateClientDetails = z.infer<typeof updateClientDetailsSchema>;
export type UpdateClientDetailsInput = z.input<typeof updateClientDetailsSchema>;

/** The viewer's private note. Saving an empty one removes it. */
export const clientNoteSchema = z.object({
  body: z.string().max(CLIENT_NOTE_MAX_LENGTH),
});
export type ClientNote = z.infer<typeof clientNoteSchema>;

/**
 * Deleting a client is typed out, and names the owner's email the page
 * showed, so a page left open after the owner changed can't delete the
 * wrong company.
 */
export const deleteClientSchema = z.object({
  confirm: z.literal("DELETE"),
  ownerEmail: z.string().max(254).nullable(),
});
export type DeleteClient = z.infer<typeof deleteClientSchema>;

/* Owner changes and merges */

/** People a client account may have besides its owner. Live invitations hold a place. */
export const CLIENT_TEAMMATE_LIMIT = 4;

/** Typed out, because the new owner takes over the team and the company details. */
export const changeOwnerSchema = z.object({
  personId: z.uuid(),
  confirm: z.literal("OWNER"),
});
export type ChangeOwner = z.infer<typeof changeOwnerSchema>;

const mergeSideSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  ownerEmail: z.string().nullable(),
});

/** What merging `source` into `target` would move, before anyone types MERGE. */
export const mergePreviewSchema = z.object({
  source: mergeSideSchema,
  target: mergeSideSchema,
  moves: z.object({
    /** Everyone on the source account, its owner included. */
    people: z.number().int().nonnegative(),
    staff: z.number().int().nonnegative(),
    notes: z.number().int().nonnegative(),
  }),
  namesDiffer: z.boolean(),
  /** Whether the merged team stays within the teammate limit. */
  fits: z.boolean(),
});
export type MergePreview = z.infer<typeof mergePreviewSchema>;

export const mergeClientsSchema = z.object({
  from: z.uuid(),
  confirm: z.literal("MERGE"),
});
export type MergeClients = z.infer<typeof mergeClientsSchema>;

/* A client's staff team */

export const teamRoleSchema = z.enum(["account_manager", "super_admin", "admin"]);
export type TeamRoleName = z.infer<typeof teamRoleSchema>;

export const clientStaffMemberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: teamRoleSchema,
  addedAt: z.iso.datetime(),
});
export type ClientStaffMember = z.infer<typeof clientStaffMemberSchema>;

/**
 * The staff who work on a client, by column. A column the viewer may change
 * lists who they could add to it.
 */
export const clientStaffTeamSchema = z.object({
  columns: z.array(
    z.object({
      role: teamRoleSchema,
      members: z.array(clientStaffMemberSchema),
      editable: z.boolean(),
      candidates: z.array(z.object({ id: z.uuid(), name: z.string() })),
    }),
  ),
});
export type ClientStaffTeam = z.infer<typeof clientStaffTeamSchema>;

export const addClientStaffSchema = z.object({ userId: z.uuid() });
export type AddClientStaff = z.infer<typeof addClientStaffSchema>;

/* Sign-up approval */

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

export const healthSchema = z.object({
  status: z.literal("ok"),
  database: z.enum(["up", "down"]),
});
export type Health = z.infer<typeof healthSchema>;

/** The one error shape every endpoint returns. */
export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/* Sign-in and sessions */

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(200),
});
export type SignIn = z.infer<typeof signInSchema>;

export const currentUserSchema = z.object({
  id: z.uuid(),
  kind: z.enum(["staff", "client"]),
  /** Staff only: director, admin, super_admin or account_manager. */
  role: z.string().nullable(),
  name: z.string(),
  email: z.string(),
  locale: localeSchema.nullable(),
  /** Every permission key the person holds, for showing and hiding parts of the app. */
  permissions: z.array(z.string()),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;

/** Long enough to resist guessing; no composition rules (NIST SP 800-63B). */
export const PASSWORD_MIN_LENGTH = 12;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;

/** A one-time link's secret (32 random bytes, base64url), as the page read it out of the link. */
const accountTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Ask for a reset link. The reply is the same whether or not the email has an account. */
export const requestPasswordResetSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export type RequestPasswordReset = z.infer<typeof requestPasswordResetSchema>;

/** Is this link still good? Lets the page say so before anyone types a password. */
export const checkAccountTokenSchema = z.object({ token: accountTokenSchema });
export type CheckAccountToken = z.infer<typeof checkAccountTokenSchema>;

export const completePasswordResetSchema = z.object({
  token: accountTokenSchema,
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});
export type CompletePasswordReset = z.infer<typeof completePasswordResetSchema>;

/** Send (or send again) the invitation of someone who hasn't set a password yet. */
export const sendInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export type SendInvitation = z.infer<typeof sendInvitationSchema>;

/** What the invitation page shows before the person sets a password. */
export const invitationSchema = z.object({
  email: z.string(),
  name: z.string(),
  invitedBy: z.string().nullable(),
});
export type Invitation = z.infer<typeof invitationSchema>;

export const acceptInvitationSchema = z.object({
  token: accountTokenSchema,
  name: z.string().trim().min(1).max(150),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});
export type AcceptInvitation = z.infer<typeof acceptInvitationSchema>;

/** A request for a client account from the sign-in page. Staff approve it before anyone can sign in. */
export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: z.string().trim().min(1).max(150),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
  locale: localeSchema,
});
export type SignUp = z.infer<typeof signUpSchema>;

/* Audit trail */

export const auditEventSchema = z.object({
  id: z.uuid(),
  action: z.string(),
  actorUserId: z.uuid().nullable(),
  actorName: z.string().nullable(),
  targetType: z.string().nullable(),
  targetId: z.string().nullable(),
  before: z.unknown(),
  after: z.unknown(),
  via: z.enum(["browser", "ai", "system"]),
  createdAt: z.iso.datetime(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

/** Newest first. Pass nextCursor back as `before` for the next page. */
export const auditPageSchema = z.object({
  items: z.array(auditEventSchema),
  nextCursor: z.string().nullable(),
});
export type AuditPage = z.infer<typeof auditPageSchema>;

/* App shell */

const countSchema = z.number().int().nonnegative();

/**
 * Badge numbers for the menu. A count is left out when the person may not see
 * it or its module doesn't exist yet, so an empty object is a valid answer.
 */
export const shellCountsSchema = z
  .object({
    /** Team forms waiting on this staff member. */
    teamForms: countSchema,
    /** Unread messages. */
    messages: countSchema,
    /** Unread notifications. */
    notifications: countSchema,
    /** Activity reports waiting on this staff member: today's still open, or sent back. */
    activityReports: countSchema,
  })
  .partial();
export type ShellCounts = z.infer<typeof shellCountsSchema>;
