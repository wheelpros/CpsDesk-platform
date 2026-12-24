import type { AppConfig } from "../../config";

/** Each area switch and the switches it builds on. Setting one without them offers nothing. */
const PREREQUISITES = {
  MCP_GATEWAY: ["MCP_PILOT", "MCP_OAUTH_CIMD"],
  MCP_CORE_READS: [],
  MCP_STAFF_READS: ["MCP_CORE_READS"],
  MCP_CONFIRMED_CHANGES: ["MCP_CORE_READS"],
  MCP_SHARED_CHANGES: ["MCP_CORE_READS", "MCP_CONFIRMED_CHANGES"],
  MCP_ADMIN_CHANGES: ["MCP_CORE_READS", "MCP_CONFIRMED_CHANGES", "MCP_SHARED_CHANGES"],
  MCP_IMAGE_LINKS: ["MCP_CORE_READS", "MCP_CONFIRMED_CHANGES"],
  MCP_TEAM_FORMS: [
    "MCP_CORE_READS",
    "MCP_STAFF_READS",
    "MCP_CONFIRMED_CHANGES",
    "MCP_SHARED_CHANGES",
  ],
  // Separate from the other changes, so no deployment that has those on starts offering deletion.
  MCP_FORM_DELETION: [
    "MCP_CORE_READS",
    "MCP_STAFF_READS",
    "MCP_CONFIRMED_CHANGES",
    "MCP_SHARED_CHANGES",
  ],
  // One switch for the rest of the portal's pages. The settings and client account
  // tools among them also wait for the switch of the group they extend.
  MCP_PAGE_TOOLS: [
    "MCP_CORE_READS",
    "MCP_STAFF_READS",
    "MCP_CONFIRMED_CHANGES",
    "MCP_SHARED_CHANGES",
  ],
  MCP_CLIENT_ACCOUNTS: ["MCP_CORE_READS", "MCP_CONFIRMED_CHANGES", "MCP_SHARED_CHANGES"],
} as const satisfies Record<string, readonly (keyof AppConfig)[]>;

export type AreaSwitch = keyof typeof PREREQUISITES;
type Switches = Partial<
  Pick<AppConfig, AreaSwitch | "MCP_PILOT" | "MCP_PUBLIC_INQUIRIES" | "MCP_OAUTH_CIMD">
>;

/** Whether a switch is set together with everything it builds on. */
export function switchedOn(config: Switches | undefined, name: AreaSwitch) {
  return !!config?.[name] && PREREQUISITES[name].every((needed) => !!config[needed]);
}

/** Switches that are set but can't take effect, each with what it is missing. */
export function ineffectiveSwitches(config: Switches) {
  const pilot = config.MCP_PILOT ? [] : (["MCP_PILOT"] as const);
  const areas = Object.entries(PREREQUISITES).flatMap(([name, needs]) => {
    if (!config[name as AreaSwitch]) return [];
    const missing = [...new Set([...pilot, ...needs.filter((needed) => !config[needed])])];
    return missing.length ? [{ name, missing }] : [];
  });
  const publicForms =
    config.MCP_PUBLIC_INQUIRIES && !config.MCP_PILOT
      ? [{ name: "MCP_PUBLIC_INQUIRIES", missing: pilot }]
      : [];
  return [...areas, ...publicForms];
}
