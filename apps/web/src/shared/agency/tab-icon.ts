import type { Agency } from "@cpsdesk/contracts";
import { DEFAULT_BRAND, deriveBrandTheme } from "@cpsdesk/theme";

/** The browser tab shows the agency's initial on its colour: a logo is usually too wide to read there. */
export function applyTabIcon({ name, brand }: Pick<Agency, "name" | "brand">) {
  document.head
    .querySelector('link[rel="icon"]')
    ?.setAttribute("href", tabIconUrl(name, brand.color));
}

export function tabIconUrl(name: string, color: string | null): string {
  const { brand, brandInk } = deriveBrandTheme(color ?? DEFAULT_BRAND).light;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" rx="7" fill="${brand}"/>` +
    `<text x="16" y="23" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="${brandInk}">${initialOf(name)}</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Letters and digits only, so the initial needs no escaping in the markup. */
const initialOf = (name: string) => /[\p{L}\p{N}]/u.exec(name)?.[0].toLocaleUpperCase("en") ?? "";
