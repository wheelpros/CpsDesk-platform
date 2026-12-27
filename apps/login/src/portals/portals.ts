import { signInPortalId } from "@cpsdesk/contracts";
import { z } from "zod";
import { portalKeyMatches } from "./portal-key.js";

const bareOrigin = z
  .url({ protocol: /^https?$/ })
  .refine((value) => URL.parse(value)?.origin === value, "must be an address without a path");

const portal = z.strictObject({
  id: signInPortalId,
  origin: bareOrigin,
  keyHash: z.string().regex(/^[0-9a-f]{64}$/),
});

export type Portal = z.infer<typeof portal>;

export const portalList = z
  .array(portal)
  .refine((all) => new Set(all.map(({ id }) => id)).size === all.length, "repeats a portal id");

/** The portals allowed to use the shared sign-in. Nothing else is ever sent a person or an answer. */
export class Portals {
  private readonly byId: Map<string, Portal>;

  constructor(portals: Portal[]) {
    this.byId = new Map(portals.map((entry) => [entry.id, entry]));
  }

  find(id: string): Portal | null {
    return this.byId.get(id) ?? null;
  }

  authenticate(id: string, key: string): Portal | null {
    const found = this.find(id);
    return found && portalKeyMatches(key, found.keyHash) ? found : null;
  }
}
