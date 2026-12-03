import { deriveBrandTheme, type BrandShades } from "@cpsdesk/theme";
import type { AgencyBrand } from "@cpsdesk/contracts";

const VARIABLES: Record<keyof BrandShades, string> = {
  brand: "--agency-brand",
  brandHover: "--agency-brand-hover",
  brandInk: "--agency-brand-ink",
  brandSoft: "--agency-brand-soft",
  focus: "--agency-focus",
};

/**
 * Paints the app in the agency's colour. styles/tokens.css reads these variables for
 * each theme. They are set through the style API rather than a <style> tag, so
 * the Content-Security-Policy can keep refusing inline styles.
 */
export function applyBrand(brand: AgencyBrand, root: HTMLElement = document.documentElement) {
  const style = root.style;
  for (const name of Object.values(VARIABLES)) {
    style.removeProperty(name);
    style.removeProperty(`${name}-dark`);
  }
  if (!brand.color) return;
  const theme = deriveBrandTheme(brand.color);
  for (const [shade, name] of Object.entries(VARIABLES) as [keyof BrandShades, string][]) {
    style.setProperty(name, theme.light[shade]);
    style.setProperty(`${name}-dark`, theme.dark[shade]);
  }
}
