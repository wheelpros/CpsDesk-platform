import { execFileSync } from "node:child_process";

/**
 * Re-seeds before every run. Seeding is idempotent, and it puts the demo
 * invitees back to "invited", so the invitation journey can run again.
 */
export default function globalSetup() {
  execFileSync("pnpm", ["--filter", "@cpsdesk/db", "seed"], { stdio: "inherit" });
}
