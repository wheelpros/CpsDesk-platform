import { ForbiddenException, Logger, NotFoundException } from "@nestjs/common";
import { z } from "zod";
import {
  contentWarning,
  staffReadAreas,
  readAreas,
  readReply,
  type ReadName,
} from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import type { StaffPrincipal } from "../access/principal";
import { attachRecord } from "./attachments";
import type { StaffTool } from "./staff-tool";

// Publish a compact envelope for the additional tools so a fully approved list
// fits in 64 KiB. Every reply is still projected and validated with its exact schema.
const envelope = readReply(z.looseObject({}));
export const readFailure = "Unable to read this data. Try again later.";

const logger = new Logger("ReadTool");

const isHidden = (error: unknown) =>
  error instanceof NotFoundException || error instanceof ForbiddenException;

// Only the type is safe to log. Messages can contain queries and private values.
function logFailure(operation: ReadName, requestId: string, error: unknown) {
  logger.error({
    event: "mcp_read_failed",
    operation,
    requestId,
    errorType: error instanceof Error ? error.name : "unknown",
  });
}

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
  available?: (holds: ReadonlySet<Permission>, p: StaffPrincipal) => boolean,
): StaffTool {
  const inputSchema: z.ZodObject = input;
  const access = readAreas[name];
  const outputSchema = readReply(output);
  return {
    name,
    access,
    available: (p) => {
      const holds = p.access.get(access);
      return !!holds && (!available || available(holds, p));
    },
    register(server, principal, attachments) {
      async function read(args: unknown, signal: AbortSignal) {
        try {
          const holds = principal.access.get(access);
          if (!holds || (available && !available(holds, principal))) throw new ForbiddenException();
          const data = await run(principal, input.parse(args), holds);
          return outputSchema.parse({ warning: contentWarning, untrusted_content: data });
        } catch (error) {
          if (!isHidden(error) && !signal.aborted) logFailure(name, principal.requestId, error);
          throw error;
        }
      }
      if (attachments) attachRecord(server, name, read);
      // Output schemas are optional in MCP. Leave room for draft input schemas on
      // write-enabled connections. The server always checks the exact response.
      const hasWrites = [...principal.access.keys()].some((scope) => scope.endsWith(":write"));
      server.registerTool(
        name,
        {
          description,
          inputSchema,
          ...(hasWrites
            ? {}
            : { outputSchema: Object.hasOwn(staffReadAreas, name) ? envelope : outputSchema }),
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
            const structuredContent = await read(args, ctx.mcpReq.signal);
            ctx.mcpReq.signal.throwIfAborted();
            return {
              structuredContent,
              content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
            };
          } catch (error) {
            // The SDK would otherwise return the exception message, including database details.
            const text = isHidden(error) ? "Not found" : readFailure;
            return { isError: true, content: [{ type: "text" as const, text }] };
          }
        },
      );
    },
  };
}
