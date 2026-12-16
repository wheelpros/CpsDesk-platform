/** The URL carries the content hash, so a new logo shows at once and an old one caches forever. */
export function companyLogoUrlOf(
  accountId: string,
  sha256: string | null | undefined,
): string | null {
  return sha256 ? `/api/companies/${accountId}/logo?v=${sha256.slice(0, 16)}` : null;
}
