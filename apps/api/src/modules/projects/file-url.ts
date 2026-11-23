/** The URL carries part of the content hash, so a replaced file never shows from cache. */
export function fileUrlOf(file: { id: string; sha256: string }): string {
  return `/api/files/${file.id}?v=${file.sha256.slice(0, 16)}`;
}
