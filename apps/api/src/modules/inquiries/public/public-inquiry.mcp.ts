import { toolTitle } from "../../mcp/registry/tool-title";
import { HttpException, Injectable, NotFoundException } from "@nestjs/common";
import {
  ProtocolError,
  ResourceNotFoundError,
  ResourceTemplate,
  type McpServer,
} from "@modelcontextprotocol/server";
import {
  contentWarning,
  openInquiryInput,
  prepareInquiryInput,
  submitInquiryInput,
} from "@cpsdesk/contracts";
import type { z } from "zod";
import { changeFailure, unknownOutcome } from "../../mcp/changes/change-tools";
import { UnknownChange } from "../../mcp/changes/confirmation.service";
import { logFailure } from "../../mcp/registry/log-failure";
import { readFailure } from "../../mcp/registry/read-tool";
import { InquirySubmissionService, type InquiryCall } from "./inquiry-submission.service";

const prompt = [
  "Ask me for the slug from my public /i/ link and open it with get_inquiry. Stop if closed.",
  "Ask for my name, only the contact fields enabled on the form and my answers. Do not invent answers.",
  "Use prepare_inquiry_submission with the same slug and formToken. Show me the entire summary as plain text.",
  "Ask for my explicit agreement before calling submit_inquiry_response with the unchanged summary, code, slug and formToken.",
  "Keep the token and code private.",
  contentWarning,
].join(" ");

@Injectable()
export class PublicInquiryTools {
  constructor(private readonly service: InquirySubmissionService) {}

  register(server: McpServer, call: InquiryCall) {
    const tool = (
      name: string,
      description: string,
      inputSchema: z.ZodObject,
      run: (args: unknown, signal: AbortSignal) => Promise<Record<string, unknown>>,
    ) => {
      const read = name === "get_inquiry";
      server.registerTool(
        name,
        {
          title: toolTitle(name),
          description,
          inputSchema,
          annotations: {
            readOnlyHint: read,
            destructiveHint: false,
            idempotentHint: name !== "prepare_inquiry_submission",
            openWorldHint: false,
          },
        },
        async (args, ctx) => {
          const { signal } = ctx.mcpReq;
          try {
            signal.throwIfAborted();
            const structuredContent = await run(args, signal);
            return {
              structuredContent,
              content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
            };
          } catch (error) {
            let text = read ? readFailure : changeFailure;
            if (error instanceof UnknownChange) text = unknownOutcome;
            else if (error instanceof HttpException && error.getStatus() < 500)
              text =
                error.getStatus() === 400
                  ? "Check the form requirements and answers. Allow time to fill in the form."
                  : "Not found or no longer available.";
            else if (!signal.aborted)
              logFailure(
                {
                  event: read ? "mcp_read_failed" : "mcp_change_failed",
                  operation: name,
                  requestId: call.requestId,
                },
                error,
              );
            return { isError: true, content: [{ type: "text" as const, text }] };
          }
        },
      );
    };
    tool(
      "get_inquiry",
      "Open the public form by the slug from its /i/ link. Keep formToken private.",
      openInquiryInput,
      (args) => this.service.open(call, openInquiryInput.parse(args).slug),
    );
    tool(
      "prepare_inquiry_submission",
      "Validate contact details and answers keyed by question ID. Use an array for checklist choices. Show the entire summary and ask before submitting.",
      prepareInquiryInput,
      (args, signal) => this.service.prepare(call, prepareInquiryInput.parse(args), signal),
    );
    tool(
      "submit_inquiry_response",
      "Send once only after explicit agreement. Use the original slug, formToken, code and exact summary.",
      submitInquiryInput,
      (args, signal) => this.service.submit(call, submitInquiryInput.parse(args), signal),
    );

    server.registerPrompt(
      "answer_inquiry",
      {
        title: "Answer a public inquiry form",
        description: "Help me answer a public form and review it before submitting.",
      },
      () => ({
        messages: [{ role: "user", content: { type: "text", text: prompt } }],
      }),
    );
    const template = new ResourceTemplate("cpsdesk://inquiry/{slug}", { list: undefined });
    const mimeType = "application/json";
    server.registerResource(
      "inquiry",
      template,
      { mimeType, description: "Attach a public form by slug." },
      async (uri, { slug }) => {
        try {
          if (typeof slug !== "string" || uri.href !== "cpsdesk://inquiry/" + slug)
            throw new NotFoundException();
          const data = await this.service.open(call, slug);
          return { contents: [{ uri: uri.href, mimeType, text: JSON.stringify(data) }] };
        } catch (error) {
          if (error instanceof NotFoundException)
            throw new ResourceNotFoundError(uri.href, "Not found");
          throw new ProtocolError(-32603, readFailure);
        }
      },
    );
  }
}
