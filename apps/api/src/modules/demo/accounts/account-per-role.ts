import type { UserRow } from "../../../core/auth/sessions/sessions.repository";

type Person = Pick<UserRow, "kind" | "role" | "email">;

const ROLES = ["director", "super_admin", "admin", "account_manager", "client"];

const roleOf = ({ kind, role }: Person) => (kind === "client" ? kind : role);

/** The sample's client@… owns the company with the most to look at. */
const isMainClient = ({ email }: Person) => email.startsWith("client@");

/** One account for each role, from the Director down to the client; of several, the main one or the first. */
export function accountPerRole<P extends Person>(people: readonly P[]): P[] {
  return ROLES.flatMap((role) => {
    const holders = people.filter((person) => roleOf(person) === role);
    return holders.find(isMainClient) ?? holders.slice(0, 1);
  });
}
