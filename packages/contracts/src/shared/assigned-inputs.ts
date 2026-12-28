/* What the people on a post or a phase were given to fill in, and when that is closed. */
import { z } from "zod";

/** Why the inputs people were given are closed: the client is reviewing them, or they are out. */
export const inputLockSchema = z.enum(["review", "published"]);
export type InputLock = z.infer<typeof inputLockSchema>;

/** Someone's inputs, each once and in the order the form shows them. */
export const assignedInputs = <Input extends string>(all: readonly [Input, ...Input[]]) =>
  z
    .array(z.enum(all))
    .max(all.length)
    .transform((chosen) => all.filter((input) => (chosen as readonly Input[]).includes(input)));

/** Which inputs hold something. */
export type InputState<Input extends string> = Record<Input, boolean>;

/** What someone was given and is still empty. */
export const missingInputs = <Input extends string>(
  given: readonly Input[],
  state: InputState<Input>,
): Input[] => given.filter((input) => !state[input]);

/** A text one of several people may write: what it said when they opened it, and what it says now. */
export const rewritten = <Text extends z.ZodType>(text: Text) => z.object({ from: text, to: text });
export interface Rewritten<Text> {
  from: Text;
  to: Text;
}
