/** The URL carries the content hash, so a new photo shows at once and an old one caches forever. */
export function photoUrlOf(userId: string, sha256: string | null | undefined): string | null {
  return sha256 ? `/api/people/${userId}/photo?v=${sha256.slice(0, 16)}` : null;
}
