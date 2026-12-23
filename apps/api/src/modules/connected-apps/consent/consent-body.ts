import type { AccessScope, AgencyBrand, Locale } from "@cpsdesk/contracts";
import { accessCopy } from "./access-copy";
import { changeCount, groupAreas, type AreaChoice } from "./consent-areas";
import { consentCopy } from "./consent-copy";
import { areaIcon, chevron, linkIcon } from "./consent-icons";

export const escapeText = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export type AgencyIdentity = AgencyBrand & { name: string };
export type Choice = {
  ticket: string;
  name: string;
  app: string;
  callbackOrigin: string;
  allowed: boolean;
  offered: readonly AccessScope[];
};

function agencyLogo({ name, logoUrl, logoDarkUrl }: AgencyIdentity) {
  if (!logoUrl) return `<strong class="brand"><bdi>${escapeText(name)}</bdi></strong>`;
  const dark = logoDarkUrl
    ? `<source media="(prefers-color-scheme: dark)" srcset="${escapeText(logoDarkUrl)}">`
    : "";
  return `<picture>${dark}<img src="${escapeText(logoUrl)}" alt="${escapeText(name)}" referrerpolicy="no-referrer"></picture>`;
}

function area(locale: Locale, { scope, ticked }: AreaChoice) {
  const { names, areas } = accessCopy[locale];
  return `<label class="area"><input type="checkbox" name="access" value="${scope}"${ticked ? " checked" : ""}>${areaIcon(scope)}<span><span class="name">${names[scope]}</span><span class="detail">${areas[scope]}</span></span></label>`;
}

function choices(locale: Locale, offered: readonly AccessScope[], app: string) {
  const copy = consentCopy[locale];
  const named = (text: string) => text.replace("{{app}}", app);
  const { reads, writes, immediate } = groupAreas(offered);
  const rows = (list: AreaChoice[]) =>
    `<div class="areas">${list.map((choice) => area(locale, choice)).join("")}</div>`;
  const views = reads.length
    ? `<fieldset class="group"><legend><h2>${named(copy.see)}</h2></legend>
      <p class="hint">${reads.some(({ ticked }) => ticked) ? copy.untick : copy.tick}</p>${rows(reads)}</fieldset>`
    : "";
  const changes = writes.length
    ? `<details class="changes"${reads.length ? "" : " open"}><summary><span class="summary"><h2>${named(copy.change)}</h2><span class="hint">${changeCount(locale, writes.length)}</span></span>${chevron}</summary>
      <fieldset class="group"><legend class="hidden">${named(copy.change)}</legend>
      <p class="callout">${named(copy.confirm)}${immediate ? " " + copy.readNow : ""}</p>${rows(writes)}</fieldset></details>`
    : "";
  return views + changes;
}

export function consentBody(locale: Locale, choice: Choice, agency: AgencyIdentity) {
  const copy = consentCopy[locale];
  const app = `<bdi>${escapeText(choice.app)}</bdi>`;
  const named = (text: string) => text.replace("{{app}}", app);
  const company = agency.logoUrl ? ` · <bdi>${escapeText(agency.name)}</bdi>` : "";
  const intro = !choice.allowed
    ? copy.blocked
    : named(choice.offered.length ? copy.intro : copy.identity);
  return `<header>
      <div class="top">${agencyLogo(agency)}<p class="account"><bdi>${escapeText(choice.name)}</bdi>${company}</p></div>
      <h1>${named(copy.title)}</h1>
      <p>${intro}</p>
      <p class="app">${linkIcon}<span>${app} · <span class="hidden">${copy.appDomain} </span><bdi dir="ltr">${escapeText(new URL(choice.callbackOrigin).hostname)}</bdi></span></p>
    </header>
    <form method="post">
      <input type="hidden" name="ticket" value="${escapeText(choice.ticket)}">
      ${choice.allowed ? choices(locale, choice.offered, app) : ""}
      ${choice.allowed ? `<p class="note">${copy.disclosure}</p>` : ""}
      <div class="actions">
        <button name="decision" value="deny">${copy.deny}</button>
        ${choice.allowed ? `<button name="decision" value="allow">${copy.allow}</button>` : ""}
      </div>
    </form>`;
}
