import { z } from "zod";

/* The same shapes as the API accepts, with messages that are locale keys. */

export type CodeKind = "digits" | "recovery";

const PATTERN: Record<CodeKind, RegExp> = {
  digits: /^\d{6}$/,
  recovery: /^[a-hjkmnp-z2-9]{10}$/i,
};
const MESSAGE: Record<CodeKind, string> = {
  digits: "twoStep.codeInvalid",
  recovery: "twoStep.recoveryInvalid",
};

/** Spaces and the dash are how people read a code, not part of it. */
export const codeForm = (kind: CodeKind) =>
  z.object({
    code: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(PATTERN[kind], MESSAGE[kind])),
    trustDevice: z.boolean(),
  });
export type CodeForm = z.infer<ReturnType<typeof codeForm>>;
