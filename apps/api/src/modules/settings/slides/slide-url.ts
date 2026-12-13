/** The URL carries the picture's hash, so it may be cached for good. */
export const slideImageUrl = (id: string, sha256: string) =>
  `/api/agency/slides/${id}/image?v=${sha256.slice(0, 16)}`;
