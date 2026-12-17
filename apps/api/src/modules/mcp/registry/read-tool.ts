import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { z } from "zod";
import { contentWarning, readAreas, readReply, type ReadName } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import type { StaffPrincipal } from "../access/principal";
import type { StaffTool } from "./staff-tool";

export const readFailure = "Unable to read this data. Try again later.";

export function readTool<Input extends z.ZodObject>(
  name: ReadName,
  description: string,
  input: Input,
  output: z.ZodObject,
  run: (
    principal: StaffPrincipal,
    args: z.output<Input>,
    holds: ReadonlySet<Permission>,
  ) => Promise<unknown>,
): StaffTool {
  const inputSchema: z.ZodObject = input;
  const access = readAreas[name];
  const outputSchema = readReply(output);
  return {
    name,
    access,
    register(server, principal) {
      server.registerTool(
        name,
        {
          description,
          inputSchema,
          outputSchema,
          annotations: {
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: false,
          },
        },
        async (args, ctx) => {
          try {
            ctx.mcpReq.signal.throwIfAborted();
            const holds = principal.access.get(access);
            if (!holds) throw new ForbiddenException();
            const data = await run(principal, input.parse(args), holds);
            ctx.mcpReq.signal.throwIfAborted();
            const structuredContent = outputSchema.parse({
              warning: contentWarning,
              untrusted_content: data,
            });
            return {
              structuredContent,
              content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
            };
          } catch (error) {
            // The SDK would otherwise return the exception message, including database details.
            const text =
              error instanceof NotFoundException || error instanceof ForbiddenException
                ? "Not found"
                : readFailure;
            return { isError: true, content: [{ type: "text" as const, text }] };
          }
        },
      );
    },
  };
}
