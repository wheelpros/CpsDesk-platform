import type { CSSProperties } from "react";

const TINTS = ["document", "media", "sheet", "image", "pdf"] as const;

/** Sets the colour a form is drawn in, for `--tint` in the styles under it. */
export const tintStyle = (colour: string) => ({ "--tint": colour }) as CSSProperties;

/** The same colour for the same client everywhere. Decoration only, never the sole cue. */
export function clientTint(clientId: string): CSSProperties {
  const sum = [...clientId].reduce((total, char) => total + char.charCodeAt(0), 0);
  return tintStyle(`var(--kind-${TINTS[sum % TINTS.length]})`);
}

export const BRAND_TINT = tintStyle("var(--brand)");
