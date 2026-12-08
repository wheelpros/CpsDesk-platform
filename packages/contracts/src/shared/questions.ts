/* A question as a builder sends it, shared by Forms and Inquiries. */
import { z } from "zod";

export const QUESTION_PROMPT_MAX_LENGTH = 500;
export const QUESTION_OPTION_MAX_LENGTH = 200;

export const isUnique = (values: readonly string[]) => new Set(values).size === values.length;

interface QuestionRules<T extends readonly [string, ...string[]]> {
  types: T;
  /** The most options a checklist may hold. */
  optionLimit: number;
}

/**
 * `id` is null until the question has been saved once. Only a checklist has
 * options, so another type's leftovers are dropped.
 */
export const questionInputSchema = <const T extends readonly [string, ...string[]]>({
  types,
  optionLimit,
}: QuestionRules<T>) =>
  z
    .object({
      id: z.uuid().nullable(),
      type: z.enum(types),
      prompt: z.string().trim().min(1).max(QUESTION_PROMPT_MAX_LENGTH),
      required: z.boolean(),
      options: z
        .array(z.string().trim().min(1).max(QUESTION_OPTION_MAX_LENGTH))
        .max(optionLimit)
        .refine(isUnique, "The same option is there twice"),
      single: z.boolean(),
    })
    .transform((question) =>
      question.type === "checklist" ? question : { ...question, options: [], single: false },
    )
    .refine((question) => question.type !== "checklist" || question.options.length > 0, {
      message: "A checklist needs an option",
      path: ["options"],
    });
