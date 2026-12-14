import { mcpFixture } from "../support/mcp/fixture";
import { activityCases } from "./mcp/activity";
import { resilienceCases } from "./mcp/resilience";

// Keep load and outage probes on a separate issuer so they don't consume the OAuth suite's IP quota.
const fixture = mcpFixture();
activityCases(fixture);
resilienceCases(fixture);
