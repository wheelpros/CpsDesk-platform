import {
  ResourceNotFoundError,
  ProtocolError,
  ResourceTemplate,
  type McpServer,
} from "@modelcontextprotocol/server";
import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { ReadName } from "@cpsdesk/contracts";

const attachments = [
  { kind: "client", tool: "get_client_overview" },
  { kind: "project", tool: "get_project" },
  { kind: "form", tool: "get_form" },
] as const;

export function resourceOperation(uri: unknown) {
  if (typeof uri !== "string") return "unknown";
  return attachments.find((a) => uri.startsWith("cpsdesk://" + a.kind + "/"))?.tool ?? "unknown";
}

/** Reuse the tool's input, access check and safe reply. Never enumerate private records. */
export function attachRecord(
  server: McpServer,
  name: ReadName,
  read: (args: unknown, signal: AbortSignal) => Promise<unknown>,
) {
  const record = attachments.find((a) => a.tool === name);
  if (!record) return;
  const template = new ResourceTemplate("cpsdesk://" + record.kind + "/{id}", { list: undefined });
  const mimeType = "application/json";
  server.registerResource(
    record.kind,
    template,
    { mimeType, description: "Attach a visible " + record.kind + " by ID." },
    async (uri, { id }, ctx) => {
      try {
        if (typeof id !== "string" || uri.href !== "cpsdesk://" + record.kind + "/" + id)
          throw new NotFoundException();
        const value = await read({ id }, ctx.mcpReq.signal);
        return { contents: [{ uri: uri.href, mimeType, text: JSON.stringify(value) }] };
      } catch (error) {
        if (error instanceof NotFoundException || error instanceof ForbiddenException)
          throw new ResourceNotFoundError(uri.href, "Not found");
        throw new ProtocolError(-32603, "Unable to read this data. Try again later.");
      }
    },
  );
}
