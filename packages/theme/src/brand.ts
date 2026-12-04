import { contrastRatio, fromHsl, isHexColor, toHsl, withLightness } from "./contrast";

/** The surfaces a brand colour has to read against, per theme. Kept in step with apps/web/src/styles/tokens.css. */
export const SURFACES = {
  light: { surface: "#ffffff", canvas: "#f6f7fb", inkOnBrand: "#ffffff" },
  dark: { surface: "#171a23", canvas: "#0f1117", inkOnBrand: "#0f1117" },
} as const;

export type Scheme = keyof typeof SURFACES;

/** AA for normal text: brand-coloured text, and text on a brand-coloured button. */
export const TEXT_CONTRAST = 4.5;

/** The original portal's navy, used when an agency hasn't chosen a colour. */
export const DEFAULT_BRAND = "#1b1e3a";

export interface BrandShades {
  brand: string;
  brandHover: string;
  brandInk: string;
  brandSoft: string;
  focus: string;
}

export interface BrandTheme {
  light: BrandShades;
  dark: BrandShades;
  /** Which themes had to move the colour to stay readable. */
  adjusted: Record<Scheme, boolean>;
}

const STEP = 0.02;

/**
 * Everything the app needs from one brand colour. A colour that would be hard
 * to read is made darker (light theme) or lighter (dark theme) in small steps,
 * keeping its hue, until it passes. So no agency can pick a colour that breaks
 * the app, and the result still looks like theirs.
 */
export function deriveBrandTheme(color: string): BrandTheme {
  if (!isHexColor(color)) throw new Error(`Not a #rrggbb colour: ${color}`);
  const base = color.toLowerCase();
  const light = readableBrand(base, "light");
  const dark = readableBrand(base, "dark");
  return {
    light: shades(light, "light"),
    dark: shades(dark, "dark"),
    adjusted: { light: light !== base, dark: dark !== base },
  };
}

function readableBrand(color: string, scheme: Scheme): string {
  const { surface, canvas, inkOnBrand } = SURFACES[scheme];
  const passes = (c: string) =>
    contrastRatio(c, surface) >= TEXT_CONTRAST &&
    contrastRatio(c, canvas) >= TEXT_CONTRAST &&
    contrastRatio(c, inkOnBrand) >= TEXT_CONTRAST;
  if (passes(color)) return color;
  const direction = scheme === "light" ? -1 : 1;
  const start = toHsl(color)[2];
  for (let step = 1; step * STEP <= 1; step++) {
    const candidate = withLightness(color, start + direction * step * STEP);
    if (passes(candidate)) return candidate;
  }
  return scheme === "light" ? "#000000" : "#ffffff";
}

function shades(brand: string, scheme: Scheme): BrandShades {
  return {
    brand,
    brandHover: hoverOf(brand, SURFACES[scheme].inkOnBrand),
    brandInk: SURFACES[scheme].inkOnBrand,
    // A tint of the same hue for highlights: the original portal's #eef0f6 beside its navy.
    brandSoft: softOf(brand, scheme),
    focus: brand,
  };
}

/** A pale tint in the light theme; a muted, dark one in the dark theme so it doesn't glow. */
function softOf(brand: string, scheme: Scheme): string {
  const [hue, saturation] = toHsl(brand);
  return scheme === "light"
    ? fromHsl([hue, saturation, 0.95])
    : fromHsl([hue, saturation * 0.45, 0.2]);
}

/** A shade lighter, as the original portal's buttons did, unless that would cost readability. */
function hoverOf(brand: string, inkOnBrand: string): string {
  const lightness = toHsl(brand)[2];
  const lighter = withLightness(brand, lightness + 0.07);
  if (contrastRatio(lighter, inkOnBrand) >= TEXT_CONTRAST) return lighter;
  return withLightness(brand, lightness - 0.07);
}
