import { z } from "zod";
import { publicLeadSchema } from "../inquiries/requests";
import { publicInquirySchema, publicLeadReceiptSchema } from "../inquiries/replies";
import { confirmInput } from "./changes";
import { contentWarning } from "./reads";

// Validate the actual slug with the page lookup so malformed and missing forms look alike.
export const openInquiryInput = z.strictObject({ slug: z.string().max(256) });
const formToken = z.string().regex(/^[0-9]{13}\.[\w-]{43}\.[\w-]{43}$/);
export const inquiryAttachment = z.strictObject({
  warning: z.literal(contentWarning),
  untrusted_content: publicInquirySchema,
  formToken: formToken.optional(),
});
export const prepareInquiryInput = publicLeadSchema
  .omit({ website: true, startedAt: true })
  .extend({ ...openInquiryInput.shape, formToken })
  .strict();
export const submitInquiryInput = confirmInput.extend({ ...openInquiryInput.shape, formToken });
export const submittedInquiry = z.strictObject({
  status: z.literal("submitted"),
  warning: z.literal(contentWarning),
  untrusted_content: publicLeadReceiptSchema,
});
export type PrepareInquiry = z.output<typeof prepareInquiryInput>;
export type SubmitInquiry = z.output<typeof submitInquiryInput>;
