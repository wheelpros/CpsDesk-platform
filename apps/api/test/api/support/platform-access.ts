import { statusCommands } from "../../../src/cli/agencies/change-status";
import type { PlatformAccess } from "../../../src/platform/agencies/open-agency";
import type { TestApp } from "./test-app";

/** Platform access whose public address is the API under test. */
export function platformAccess(
  testApp: TestApp,
  overrides: Partial<PlatformAccess> = {},
): PlatformAccess {
  const request = (async (url: string) => {
    const { host, pathname } = new URL(url);
    const reply = await testApp.app.inject({ method: "GET", url: pathname, headers: { host } });
    return new Response(reply.body, { status: reply.statusCode });
  }) as unknown as typeof fetch;
  return { config: testApp.config, ownerUrl: testApp.database.ownerUrl, request, ...overrides };
}

/** Runs a lifecycle command as an operator would, and returns what it printed. */
export async function changeStatus(
  testApp: TestApp,
  change: keyof typeof statusCommands,
  subdomain: string,
): Promise<string> {
  const argv = ["--subdomain", subdomain];
  return (await statusCommands[change].run(argv, platformAccess(testApp))).lines.join("\n");
}
