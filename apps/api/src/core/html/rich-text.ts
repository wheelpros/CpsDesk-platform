import sanitizeHtml from "sanitize-html";

/**
 * The one rich-text sanitiser. Everything written as rich text
 * passes through it on the way in, so what's stored is already safe and
 * every reader (the editor, the phase page, the client) renders the same
 * markup. Only plain formatting survives; links keep http, https and mailto
 * addresses only, and open in a new tab without access to the portal.
 */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "a", "blockquote"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  // Text inside these is dropped with the tag, not kept as words.
  nonTextTags: ["style", "script", "textarea", "option", "noscript", "title", "iframe"],
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...(attribs.href ? { href: attribs.href } : {}),
        target: "_blank",
        rel: "noopener noreferrer nofollow",
      },
    }),
  },
};

/** A link whose address was refused keeps its words, not an empty <a>. */
const UNWRAP_DEAD_LINKS: sanitizeHtml.IOptions = {
  ...OPTIONS,
  transformTags: {
    a: (tagName, attribs) =>
      attribs.href ? { tagName, attribs } : { tagName: "span", attribs: {} },
  },
};

/** A browser starts a list inside its paragraph, which leaves an empty one on either side. A blank line has a <br>. */
const EMPTY_PARAGRAPH = /<p><\/p>/g;

const TEXT_ONLY: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
  nonTextTags: OPTIONS.nonTextTags,
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

export interface SanitizedRichText {
  html: string;
  /** The characters a reader sees, for the length limit. */
  textLength: number;
}

export function sanitizeRichText(html: string): SanitizedRichText {
  const allowed = sanitizeHtml(html, OPTIONS).replace(EMPTY_PARAGRAPH, "");
  const clean = sanitizeHtml(allowed, UNWRAP_DEAD_LINKS).trim();
  const text = sanitizeHtml(clean, TEXT_ONLY)
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return { html: text ? clean : "", textLength: [...text].length };
}
