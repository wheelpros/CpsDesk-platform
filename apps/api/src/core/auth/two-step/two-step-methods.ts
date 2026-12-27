import type { TwoStepMethod } from "@cpsdesk/contracts";
import { isDirector } from "@cpsdesk/permissions";
import type { UserRow } from "../sessions/sessions.repository";
import type { TwoStepSettings } from "./two-step-settings.repository";

/**
 * Where a person's codes may come from, the recommended one first. A password
 * reset reaches the same inbox as an emailed code, so whoever reads the inbox
 * holds both steps. The Director can change everything in the agency, so
 * theirs needs the app.
 */
export function methodsFor({ kind, role }: Pick<UserRow, "kind" | "role">): TwoStepMethod[] {
  return isDirector({ kind, role }) ? ["app"] : ["app", "email"];
}

/** Null for nothing set up, and for a method the person's role no longer allows. */
export function acceptedSettings(
  user: Pick<UserRow, "kind" | "role">,
  settings: TwoStepSettings | null,
): TwoStepSettings | null {
  return settings && methodsFor(user).includes(settings.method) ? settings : null;
}
