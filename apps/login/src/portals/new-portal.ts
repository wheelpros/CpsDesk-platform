import { hashPortalKey, newPortalKey } from "./portal-key.js";
import { portalList } from "./portals.js";

/** Prints what to add on each side for a new portal. Nothing is stored. */
const [id, origin] = process.argv.slice(2);
const key = newPortalKey();
const entry = portalList.safeParse([{ id, origin, keyHash: hashPortalKey(key) }]);

if (!entry.success) {
  console.error("Usage: pnpm --filter @cpsdesk/login portal <id> https://portal.example.com");
  process.exit(1);
}

console.log(`Add to LOGIN_PORTALS on the sign-in service:
${JSON.stringify(entry.data[0])}

Set on the portal's API, and keep the key secret:
GOOGLE_SHARED_PORTAL=${id}
GOOGLE_SHARED_KEY=${key}`);
