import { DEFAULT_BRAND, deriveBrandTheme } from "@cpsdesk/theme";
import { textDirectionOf, type Locale } from "@cpsdesk/contracts";

export interface EmailBrand {
  name: string;
  color: string | null;
}

export interface EmailContent {
  locale: Locale;
  brand: EmailBrand;
  heading: string;
  paragraphs: string[];
  /** A code to copy, in large figures under the paragraphs. */
  code?: string;
  /** Lines after the code. */
  closing?: string[];
  /** Left out when there is nothing to open, as for a guest with no account. */
  action?: { label: string; url: string };
  /** Small print under the button, such as when the link stops working. */
  footnote?: string;
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/**
 * One layout for every email: the agency's name, a heading, a few lines, one
 * button in the agency's colour, and the plain link for clients that strip
 * buttons. Inline styles and tables, because that is what mail clients read.
 */
export function renderEmail(content: EmailContent): { html: string; text: string } {
  const dir = textDirectionOf(content.locale);
  const align = dir === "rtl" ? "right" : "left";
  const { brand, brandInk } = deriveBrandTheme(content.brand.color ?? DEFAULT_BRAND).light;
  const name = escapeHtml(content.brand.name);
  const url = content.action ? escapeHtml(content.action.url) : "";
  const paragraphs = paragraphsHtml(content.paragraphs);
  const code = content.code ? codeHtml(content.code, align) : "";
  const closing = paragraphsHtml(content.closing ?? []);

  const html = `<!doctype html>
<html lang="${content.locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(content.heading)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f6f7fb;font-family:Arial,Tahoma,sans-serif;color:#101828">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px">
<tr><td dir="${dir}" style="padding:34px;text-align:${align};font-size:14px">
<p style="margin:0 0 24px;font-size:18px;font-weight:800;color:${brand}">${name}</p>
<h1 style="margin:0 0 12px;font-size:22px">${escapeHtml(content.heading)}</h1>
${paragraphs}${code}${closing}
${content.action ? actionHtml(content.action.label, url, content.footnote ?? "", brand, brandInk, align) : ""}
</td></tr></table>
</td></tr></table>
</body></html>`;

  const text = [
    content.brand.name,
    "",
    content.heading,
    "",
    ...[
      ...content.paragraphs,
      ...(content.code ? [content.code] : []),
      ...(content.closing ?? []),
    ].flatMap((line) => [line, ""]),
    ...(content.action ? [`${content.action.label}: ${content.action.url}`, ""] : []),
    ...(content.footnote ? [content.footnote] : []),
  ]
    .join("\n")
    .trimEnd();

  return { html, text };
}

const paragraphsHtml = (lines: string[]) =>
  lines
    .map((line) => `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(line)}</p>`)
    .join("");

/** Read left to right in every language. */
const codeHtml = (code: string, align: string) =>
  `<p dir="ltr" style="margin:0 0 16px;font-size:32px;font-weight:800;letter-spacing:6px;text-align:${align}">${escapeHtml(code)}</p>`;

function actionHtml(
  label: string,
  url: string,
  footnote: string,
  brand: string,
  brandInk: string,
  align: string,
) {
  return `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;padding:16px 28px;border-radius:12px;background:${brand};color:${brandInk};font-weight:800;text-decoration:none">${escapeHtml(label)}</a></p>
<p style="margin:0 0 8px;color:#667085;font-size:12px;line-height:1.5">${escapeHtml(footnote)}</p>
<p dir="ltr" style="margin:0;color:#667085;font-size:12px;word-break:break-all;text-align:${align}">${url}</p>`;
}
