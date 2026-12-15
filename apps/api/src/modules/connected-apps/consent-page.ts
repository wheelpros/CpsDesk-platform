import { newToken } from "../../core/auth/tokens";
import { textDirectionOf, type Locale } from "@cpsdesk/contracts";
import type { FastifyReply } from "fastify";
import { consentCopy } from "./consent-copy";

const escapeText = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
type Choice = {
  ticket: string;
  name: string;
  agency: string;
  app: string;
  callbackOrigin: string;
  allowed: boolean;
};

export function consentPage(reply: FastifyReply, locale: Locale, choice?: Choice) {
  const nonce = newToken();
  const [title, explanation, allow, deny, signIn, returnHere, blocked] = consentCopy[locale];
  const body = choice
    ? `<h1>${title}</h1><h2><bdi>${escapeText(choice.app)}</bdi></h2>
 <p><bdi>${escapeText(choice.name)}</bdi> · <bdi>${escapeText(choice.agency)}</bdi></p>
 <p>${choice.allowed ? explanation : blocked}</p><form method="post">
 <input type="hidden" name="ticket" value="${choice.ticket}">
 <button name="decision" value="deny">${deny}</button>
 ${choice.allowed ? `<button name="decision" value="allow">${allow}</button>` : ""}</form>`
    : `<h1>${signIn}</h1><p>${returnHere}</p><a href="/" target="_blank" rel="noopener noreferrer">${signIn}</a>`;
  return reply
    .header("cache-control", "no-store")
    .header("referrer-policy", "same-origin")
    .header(
      "content-security-policy",
      `default-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'nonce-${nonce}'; form-action 'self'${choice ? " " + choice.callbackOrigin : ""}`,
    )
    .type("text/html; charset=utf-8")
    .send(`<!doctype html><html lang="${locale}" dir="${textDirectionOf(locale)}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · CpsDesk</title>
 <style nonce="${nonce}">
 :root{color-scheme:light dark;--brand:light-dark(#0f766e,#5eead4);--on-brand:light-dark(white,#042f2e);--surface:light-dark(white,#182224);--page:light-dark(#f2f6f6,#0e1516)}
 body{margin:0;display:grid;place-items:center;min-height:100svh;background:var(--page);font:1rem/1.6 system-ui}
 main{max-width:26rem;background:var(--surface);padding:clamp(1.25rem,5vw,2.5rem);margin:1rem;border-radius:1rem;overflow-wrap:anywhere}
 strong,a{color:var(--brand)}h1{line-height:1.3;font-size:1.6rem}h2{margin-block-end:0;font-size:1.1rem}h2+p{margin-block-start:0}
 form{display:flex;flex-wrap:wrap;gap:.75rem;margin-block-start:2rem}button{cursor:pointer;flex:auto;font:inherit;padding:.7rem 1rem;border-radius:.6rem;color:inherit;background:transparent;border:1px solid currentColor}
 button[value=allow]{background:var(--brand);color:var(--on-brand);border-color:var(--brand)}
 </style></head><body><main><strong>CpsDesk</strong>${body}</main></body></html>`);
}
