/**
 * Content-Disposition for a stored file. Documents always download, so a
 * browser never renders one in the portal's origin; the name goes in both
 * the plain (ASCII) and the RFC 5987 (UTF-8) form, for Arabic names.
 */
export function contentDisposition(kind: "attachment" | "inline", name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
