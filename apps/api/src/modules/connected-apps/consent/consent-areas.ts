import { isClientScope, type AccessScope, type Locale } from "@cpsdesk/contracts";
import { consentCopy } from "./consent-copy";

/** Sensitive areas require an explicit choice. Identity is stated above and isn't a choice. */
const sensitive = new Set<AccessScope>([
  "announcements:read",
  "client_notes:read",
  "messages:read",
  "settings:read",
  "permissions:read",
  "tracking:read",
  "inquiries:read",
  "forms:read",
  "team_forms:read",
  "reports:read",
  "staff:read",
  "help_center:read",
  "files:read",
  "contracts:read",
  "sign_ups:read",
  "team_work:read",
]);
/** Changes that happen without a summary to confirm in chat. */
const immediate = new Set<AccessScope>([
  "notifications:write",
  "messages:write",
  "my_notifications:write",
  "my_messages:write",
]);

export type AreaChoice = { scope: AccessScope; ticked: boolean };
export type AreaGroups = { reads: AreaChoice[]; writes: AreaChoice[]; immediate: boolean };

const isWrite = (scope: AccessScope) => scope.endsWith(":write");
const startsTicked = (scope: AccessScope) =>
  !isClientScope(scope) && !isWrite(scope) && !sensitive.has(scope);

/** Views first, changes behind a fold-out, in the order the server offered them. */
export function groupAreas(offered: readonly AccessScope[]): AreaGroups {
  const choices = offered.map((scope) => ({ scope, ticked: startsTicked(scope) }));
  return {
    reads: choices.filter(({ scope }) => !isWrite(scope)),
    writes: choices.filter(({ scope }) => isWrite(scope)),
    immediate: offered.some((scope) => immediate.has(scope)),
  };
}

export function changeCount(locale: Locale, count: number) {
  const forms = consentCopy[locale].count;
  const form = forms[new Intl.PluralRules(locale).select(count)] ?? forms.other;
  return form.replace("{{count}}", String(count));
}
