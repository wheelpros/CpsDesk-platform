/* Two-step sign-in: the code asked for after a password, Google or an invitation. */
import { z } from "zod";
import { currentUserSchema } from "./replies";

export const TWO_STEP_METHODS = ["app", "email"] as const;
export const twoStepMethodSchema = z.enum(TWO_STEP_METHODS);
export type TwoStepMethod = z.infer<typeof twoStepMethodSchema>;

/** How long "Trust this device" skips the code. */
export const TRUSTED_DEVICE_DAYS = 30;
/** How many one-time recovery codes a person gets. */
export const RECOVERY_CODE_COUNT = 10;

/** The code from the app or the email. Apps show it with a space in the middle. */
const sixDigitsSchema = z
  .string()
  .max(20)
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/));

/** Typed by hand from paper, so case, spaces and the dash don't matter. */
const recoveryCodeSchema = z
  .string()
  .max(30)
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-HJKMNP-Z2-9]{10}$/));

export const twoStepCodeSchema = z.union([sixDigitsSchema, recoveryCodeSchema]);

export const setUpTwoStepSchema = z.object({
  method: twoStepMethodSchema,
  code: sixDigitsSchema,
  trustDevice: z.boolean(),
});
export type SetUpTwoStep = z.infer<typeof setUpTwoStepSchema>;

export const verifyTwoStepSchema = z.object({ code: twoStepCodeSchema, trustDevice: z.boolean() });
export type VerifyTwoStep = z.infer<typeof verifyTwoStepSchema>;

/** A signed-in person proving it's them before changing their own two-step sign-in. */
export const confirmTwoStepSchema = z.object({ code: twoStepCodeSchema });
export type ConfirmTwoStep = z.infer<typeof confirmTwoStepSchema>;

/** The password was right, but the sign-in still needs a code. */
export const twoStepNeededSchema = z.object({ twoStep: z.literal(true) });
export type TwoStepNeeded = z.infer<typeof twoStepNeededSchema>;

export const signInReplySchema = z.union([currentUserSchema, twoStepNeededSchema]);
export type SignInReply = z.infer<typeof signInReplySchema>;

/** Where a sign-in that waits for its code stands. */
export const twoStepStateSchema = z.object({
  /** Setting two-step sign-in up for the first time, or giving a code. */
  step: z.enum(["setup", "verify"]),
  /** Where this person's codes come from; null until it is set up. */
  method: twoStepMethodSchema.nullable(),
  /** What they may set up, the recommended one first. The Director only gets the app. */
  choices: z.array(twoStepMethodSchema),
  email: z.string(),
});
export type TwoStepState = z.infer<typeof twoStepStateSchema>;

/** For adding the account to an authenticator app: the QR code's content, and the key to type instead. */
export const twoStepAppSchema = z.object({ uri: z.string(), key: z.string() });
export type TwoStepApp = z.infer<typeof twoStepAppSchema>;

/** Shown once; only their hashes are kept. */
export const recoveryCodesSchema = z.object({ recoveryCodes: z.array(z.string()) });
export type RecoveryCodes = z.infer<typeof recoveryCodesSchema>;

export const twoStepSetUpSchema = recoveryCodesSchema.extend({ user: currentUserSchema });
export type TwoStepSetUp = z.infer<typeof twoStepSetUpSchema>;

/** A person's own two-step sign-in, for their Profile page. */
export const myTwoStepSchema = z.object({
  /** Null for someone who signed in before it was asked for: they set it up next time. */
  method: twoStepMethodSchema.nullable(),
  setUpAt: z.iso.datetime().nullable(),
  recoveryCodesLeft: z.number().int().nonnegative(),
});
export type MyTwoStep = z.infer<typeof myTwoStepSchema>;
