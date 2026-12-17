import { readPage, readPageOf } from "../mcp/paging";
import { activityQuery } from "../mcp/activity";
import { auditQuerySchema } from "./requests";
import { auditEventSchema } from "./replies";
export const trackingInput = auditQuerySchema
  .pick({ area: true, via: true, from: true, to: true })
  .extend({ page: readPage })
  .strict();
export const trackingOutput = readPageOf(
  auditEventSchema
    .pick({ id: true, action: true, area: true, via: true, createdAt: true })
    .extend({ actor: auditEventSchema.shape.actor.pick({ name: true, role: true }) }),
);
export const aiActivityInput = activityQuery
  .pick({ outcome: true, day: true })
  .extend({ page: readPage });
