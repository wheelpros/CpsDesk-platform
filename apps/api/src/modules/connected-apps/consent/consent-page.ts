import {
  textDirectionOf,
  isClientScope,
  type AccessScope,
  type AgencyBrand,
  type Locale,
} from "@cpsdesk/contracts";
import type { FastifyReply } from "fastify";
import { newToken } from "../../../core/auth/tokens";
import { accessCopy } from "./access-copy";
import { consentCopy } from "./consent-copy";
import { consentStyles } from "./consent-styles";

const escapeText = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

type AgencyIdentity = AgencyBrand & { name: string };
type Choice = {
  ticket: string;
  name: string;
  app: string;
  callbackOrigin: string;
  allowed: boolean;
  offered: readonly AccessScope[];
};

function agencyLogo({ name, logoUrl, logoDarkUrl }: AgencyIdentity) {
  if (!logoUrl) return `<strong><bdi>${escapeText(name)}</bdi></strong>`;
  const dark = logoDarkUrl
    ? `<source media="(prefers-color-scheme: dark)" srcset="${escapeText(logoDarkUrl)}">`
    : "";
  return `<picture>${dark}<img src="${escapeText(logoUrl)}" alt="${escapeText(name)}" referrerpolicy="no-referrer"></picture>`;
}

const writes = (areas: readonly AccessScope[]) => areas.some((area) => area.endsWith(":write"));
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
]);
/** Sensitive areas require an explicit choice. Identity is stated above and isn't a choice. */
function accessChoices(locale: Locale, offered: readonly AccessScope[]) {
  if (!offered.length) return "";
  const { choose, limit, areas } = accessCopy[locale];
  const rows = offered.map(
    (scope) =>
      `<label><input type="checkbox" name="access" value="${scope}"${isClientScope(scope) || scope.endsWith(":write") || sensitive.has(scope) ? "" : " checked"}>${areas[scope]}</label>`,
  );
  return `<fieldset aria-describedby="access-limit">
        <legend>${writes(offered) ? accessCopy[locale].actions : choose}</legend>
        <p id="access-limit" class="notice">${writes(offered) ? accessCopy[locale].changes : limit}</p>
        ${rows.join("")}
      </fieldset>`;
}

function decision(locale: Locale, choice: Choice, agency: AgencyIdentity) {
  const { appDomain, explanation, disclosure, allow, deny, blocked } = consentCopy[locale];
  const account = `<bdi>${escapeText(choice.name)}</bdi>`;
  const company = agency.logoUrl ? ` · <bdi>${escapeText(agency.name)}</bdi>` : "";
  return `<p class="account">${account}${company}</p>
    <section>
      <h2><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><bdi>${escapeText(choice.app)}</bdi></h2>
      <p>${appDomain} <bdi dir="ltr">${escapeText(new URL(choice.callbackOrigin).hostname)}</bdi></p>
      <p>${choice.allowed ? (writes(choice.offered) ? accessCopy[locale].actions : explanation) : blocked}</p>
    </section>
    ${choice.allowed ? `<p class="notice">${disclosure}</p>` : ""}
    <form method="post">
      <input type="hidden" name="ticket" value="${escapeText(choice.ticket)}">
      ${choice.allowed ? accessChoices(locale, choice.offered) : ""}
      <button name="decision" value="deny">${deny}</button>
      ${choice.allowed ? `<button name="decision" value="allow">${allow}</button>` : ""}
    </form>`;
}

export function consentPage(
  reply: FastifyReply,
  locale: Locale,
  agency: AgencyIdentity,
  choice: Choice,
) {
  const nonce = newToken();
  const { title } = consentCopy[locale];
  return reply
    .header("cache-control", "no-store")
    .header("referrer-policy", "same-origin")
    .header(
      "content-security-policy",
      `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self'; style-src 'nonce-${nonce}'; form-action 'self' ${choice.callbackOrigin}`,
    )
    .type("text/html; charset=utf-8")
    .send(`<!doctype html><html lang="${locale}" dir="${textDirectionOf(locale)}"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title} · ${escapeText(agency.name)}</title>
    <style nonce="${nonce}">${consentStyles(agency.color)}</style>
    </head><body><main>${agencyLogo(agency)}<h1>${title}</h1>${decision(locale, choice, agency)}</main></body></html>`);
}
