import type { Actor } from "@cpsdesk/db";

/** What the portal does by itself, with nobody signed in. */
export const systemActor: Actor = {
  via: "system",
  userId: null,
  ipAddress: null,
  requestId: null,
};
