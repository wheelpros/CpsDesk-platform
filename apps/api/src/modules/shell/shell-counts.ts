import type { ShellCounts } from "@cpsdesk/contracts";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";

/**
 * One module's menu badge. Each module that has one (team forms, messages,
 * notifications, activity reports) provides a source under SHELL_COUNT_SOURCES,
 * counting through its own repository inside withTenant. A source answers
 * undefined when the person may not see that count, and it is left out.
 */
export interface ShellCountSource {
  key: keyof ShellCounts;
  count(agencyId: string, user: UserRow): Promise<number | undefined>;
}

export const SHELL_COUNT_SOURCES = Symbol("SHELL_COUNT_SOURCES");
