import { textDirectionOf, type Locale } from "@cpsdesk/contracts";
import type { FastifyReply } from "fastify";
import { newToken } from "../../../core/auth/tokens";
import { consentBody, escapeText, type AgencyIdentity, type Choice } from "./consent-body";
import { consentCopy } from "./consent-copy";
import { consentStyles } from "./consent-styles";

export function consentPage(
  reply: FastifyReply,
  locale: Locale,
  agency: AgencyIdentity,
  choice: Choice,
) {
  const nonce = newToken();
  const title = consentCopy[locale].title.replace("{{app}}", escapeText(choice.app));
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
    </head><body><main>${consentBody(locale, choice, agency)}</main></body></html>`);
}
