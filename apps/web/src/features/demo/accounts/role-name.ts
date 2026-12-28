import type { CurrentUser, DemoAccount } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { isolate } from "@/shared/lib/bidi";

type Person = Pick<CurrentUser, "kind" | "role">;

/** Tells the demo's roles apart: "director", "admin", … or "client". */
export const roleKeyOf = ({ kind, role }: Person): string => role ?? kind;

/** "Director", "Admin", … or "Client". */
export function roleName({ kind, role }: Person, t: TFunction): string {
  return kind === "client" ? t("shell.client") : t(`roles.${role}`, { defaultValue: "" });
}

/** A role by its name alone, except the visitor's own: "Director · Lina Haddad". */
export function accountLabel(account: DemoAccount, t: TFunction): string {
  const role = roleName(account, t);
  return account.name ? `${role} · ${isolate(account.name)}` : role;
}
