import { parseArgs, type ParseArgsConfig } from "node:util";
import { z } from "zod";
import type { PlatformAccess } from "../../platform/agencies/open-agency";

export interface Outcome {
  lines: string[];
  /** False when something is left to do; the process then exits with 1. */
  isComplete: boolean;
}

export interface Command {
  usage: string;
  /** Checks the arguments before anything is touched, then runs. */
  run(argv: string[], access: PlatformAccess): Promise<Outcome>;
}

type Options = NonNullable<ParseArgsConfig["options"]>;
type Values<O extends Options> = ReturnType<typeof parseArgs<{ options: O }>>["values"];

interface Definition<O extends Options, I> {
  usage: string;
  options: O;
  parse: (values: Values<O>) => I;
  run: (input: I, access: PlatformAccess) => Promise<Outcome>;
}

export const commandOf = <const O extends Options, I>(definition: Definition<O, I>): Command => ({
  usage: definition.usage,
  run: (argv, access) => definition.run(readInput(definition, argv), access),
});

function readInput<O extends Options, I>({ options, parse }: Definition<O, I>, argv: string[]): I {
  const { values } = parseArgs({ args: argv, options, strict: true });
  try {
    return parse(values);
  } catch (error) {
    if (!(error instanceof z.ZodError)) throw error;
    const problems = error.issues.map(({ path, message }) => `${path.join(" ")}: ${message}`);
    throw new Error(problems.join("\n"), { cause: error });
  }
}
