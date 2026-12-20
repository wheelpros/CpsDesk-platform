import { z } from "zod";
import { JOB_TITLE_MAX_LENGTH, type MyProfile } from "@cpsdesk/contracts";

export const contactForm = z.object({
  name: z.string().trim().min(1, "profile.details.nameRequired").max(150, "shared.tooLong"),
  jobTitle: z.string().trim().max(JOB_TITLE_MAX_LENGTH, "shared.tooLong"),
});
export type ContactValues = z.infer<typeof contactForm>;

export const contactValues = ({ name, company }: MyProfile): ContactValues => ({
  name,
  jobTitle: company?.jobTitle ?? "",
});
