import type { LogoVariant } from "./agency.repository";

const LOGO_PATH = "/api/agency/logo";

/** The URL carries the content hash, so a new logo shows at once and an old one caches forever. */
export function logoUrl(variant: LogoVariant, sha256: string | undefined): string | null {
  if (!sha256) return null;
  const version = sha256.slice(0, 16);
  return variant === "light"
    ? `${LOGO_PATH}?v=${version}`
    : `${LOGO_PATH}?variant=dark&v=${version}`;
}
