import { Logger } from "@nestjs/common";

type BrokenCall = {
  event: "mcp_read_failed" | "mcp_change_failed";
  operation: string;
  requestId: string;
};

const logger = new Logger("ConnectedAppTool");

// Only the type is safe to log. Messages can contain queries and private values.
export function logFailure(call: BrokenCall, error: unknown) {
  logger.error({ ...call, errorType: error instanceof Error ? error.name : "unknown" });
}
