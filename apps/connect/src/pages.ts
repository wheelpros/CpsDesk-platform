import { readFileSync } from "node:fs";
import { LOCALES } from "@cpsdesk/contracts";
import { z } from "zod";
import { clients, resource } from "./oauth/profiles.js";
import type { App } from "./connections/connection.repository.js";
const bundle = z.object({
  gateway: z.object({
    question: z.string(),
    label: z.string(),
    hint: z.string(),
    continueText: z.string(),
    error: z.string(),
    install: z.string(),
    steps: z.string(),
    custom: z.string(),
    returning: z.string(),
    returnLink: z.string(),
  }),
});
const messages = new Map(
  LOCALES.map((lang) => {
    const path = import.meta.url.endsWith(".ts")
      ? "../../web/src/locales/" + lang + "/gateway.json"
      : "./locales/" + lang + ".json";
    return [
      lang,
      bundle.parse(JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"))).gateway,
    ];
  }),
);

export const styles = `
:root{color-scheme:light dark;--canvas:#f6f7fb;--surface:#fff;--ink:#101828;--muted:#475467;--brand:#1b1e3a;--on-brand:#fff;--line:#98a2b3;--danger:#b42318;--focus:#175cd3}
@media(prefers-color-scheme:dark){:root{--canvas:#101219;--surface:#191c25;--ink:#f5f7fb;--muted:#bac2d0;--brand:#99f6e4;--on-brand:#123631;--line:#788195;--focus:#99f6e4;--danger:#fda29b}}
*{box-sizing:border-box}
body{margin:0;min-block-size:100svh;display:grid;place-items:center;padding:1.25rem;background:var(--canvas);color:var(--ink);font:1rem/1.6 system-ui,sans-serif}
main{max-inline-size:30rem;background:var(--surface);border-radius:1.25rem;padding:clamp(1.4rem,6vw,2.5rem);box-shadow:0 12px 40px #1018280d}
header{display:flex;gap:.7rem;align-items:center;font-weight:720;font-size:1.125rem}
svg{color:var(--brand)}
h1{font-size:clamp(1.5rem,5vw,2rem);margin-block:1.8rem .75rem;line-height:1.25;letter-spacing:-.02em;text-wrap:balance}
p{margin-block:.5rem 1.5rem;color:var(--muted)}
label{font-size:.94rem;font-weight:600}
input,button{display:block;width:100%;min-height:3rem;border-radius:.65rem;padding:.65rem .9rem;font:inherit}
input{margin-block:.4rem 1.25rem;border:1px solid var(--line);color:inherit;background:var(--surface)}
button{background:var(--brand);color:var(--on-brand);font-weight:650;border:0;cursor:pointer}
button:hover{filter:brightness(1.15)}
:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
[role=alert]{color:var(--danger);margin-block:-.6rem 1rem}
code{overflow-wrap:anywhere}
code+p{margin-block-start:1.5rem}
a{color:var(--focus);font-weight:650}
`;
function languageOf(header: string) {
  const langs = header
    .toLowerCase()
    .split(",")
    .map((s) => s.trim().split(/[-;]/)[0]);
  return langs.map((l) => LOCALES.find((option) => option === l)).find(Boolean) ?? "en";
}
const attribute = (value: string) => value.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
function shell(lang: string, title: string, brand: string, body: string, head = "") {
  return `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head}
 <title>${title} · CpsDesk</title><link rel="stylesheet" href="/connect.css"></head>
 <body><main><header><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M22 11a8 8 0 1 0 0 10" stroke="var(--on-brand)" stroke-width="3" stroke-linecap="round"/></svg><bdi>${brand}</bdi></header><h1>${title}</h1>${body}</main></body></html>`;
}
/** A page, not a redirect, so the portal's form-action rule doesn't cover the hop to the app. */
export function handoff(language: string, app: App, url: string) {
  const lang = languageOf(language);
  const t = messages.get(lang)!;
  const name = clients[app].name;
  const href = attribute(url);
  return shell(
    lang,
    t.returning.replace("{{app}}", name),
    "CpsDesk · " + name,
    `<p><a href="${href}">${t.returnLink.replace("{{app}}", name)}</a></p>`,
    `<meta http-equiv="refresh" content="0;url=${href}">`,
  );
}
export function page(language = "", choice?: { ticket: string; app: App; failed?: boolean }) {
  const lang = languageOf(language);
  const t = messages.get(lang)!;
  const heading = choice ? t.question : t.install;
  const content = choice
    ? `<p id="hint">${t.hint}</p>
 <form method="post" action="/oauth/company">
 <input type="hidden" name="ticket" value="${choice.ticket}">
 <label for="company">${t.label}</label>
 <input id="company" dir="ltr" name="company" type="text" inputmode="url" placeholder="portal.example.com" autocomplete="url" autocapitalize="none" spellcheck="false" maxlength="253" required aria-describedby="hint${choice.failed ? " error" : ""}">
 ${choice.failed ? '<p role="alert" id="error">' + t.error + "</p>" : ""}
 <button type="submit">${t.continueText}</button></form>`
    : `<p>${t.custom}</p><code dir="ltr">${resource}</code><p>${t.steps}</p>`;
  return shell(
    lang,
    heading,
    "CpsDesk" + (choice ? " · " + clients[choice.app].name : ""),
    content,
  );
}
