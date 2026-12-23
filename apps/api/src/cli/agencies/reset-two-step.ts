import { z } from "zod";
import { resetTwoStep } from "../../platform/agencies/reset-two-step";
import { commandOf } from "./command";
import { presentName } from "./present-name";

const person = presentName.extend({ email: z.email().toLowerCase() });

export const resetTwoStepCommand = commandOf({
  usage: "reset-two-step --subdomain acme --email director@acme.com",
  options: { subdomain: { type: "string" }, email: { type: "string" } },
  parse: (values) => person.parse(values),
  async run(input, { config, mailer }) {
    await resetTwoStep(config, input, mailer);
    return {
      lines: [
        `Two-step sign-in was reset for ${input.email}, who is now signed out everywhere.`,
        "They set it up again at their next sign-in.",
      ],
      isComplete: true,
    };
  },
});
