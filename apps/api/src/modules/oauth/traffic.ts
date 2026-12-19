import { RouteConfig } from "@nestjs/platform-fastify";

// Classify registered routes, never raw paths, parameters, or user-supplied client IDs.
export const trafficPolicy = {
  discovery: { source: 180, agency: 600 },
  authorize: { source: 40, agency: 120 },
  resume: { source: 40, agency: 120 },
  consent: { source: 90, agency: 240 },
  token: { source: 60, agency: 180 },
  revoke: { source: 60, agency: 180 },
  publicInquiries: { source: 90, agency: 300 },
  inquiryPreparation: { source: 10, agency: 100 },
  inquirySubmission: { source: 10, agency: 100 },
  mcp: { source: 300, agency: 600 },
} as const;

export type PilotOperation = keyof typeof trafficPolicy;

declare module "fastify" {
  interface FastifyContextConfig {
    pilotOperation?: PilotOperation;
  }
}

export const PilotTraffic = (pilotOperation: PilotOperation) => RouteConfig({ pilotOperation });
