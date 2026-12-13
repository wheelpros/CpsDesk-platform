import type { BrandShades, BrandTheme, Scheme } from "@cpsdesk/theme";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { FRAMES } from "./logo-slot";

const SCHEMES: readonly Scheme[] = ["light", "dark"];

/** The colour as each theme will draw it, after any change made to keep it readable. */
export function ColorPreview({ theme }: { theme: BrandTheme }) {
  const { t } = useTranslation();
  const adjusted = SCHEMES.some((scheme) => theme.adjusted[scheme]);
  return (
    <div className="grid content-start gap-2">
      <p className="text-sm font-semibold">{t("settings.branding.color.preview")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {SCHEMES.map((scheme) => (
          <SchemeSample key={scheme} scheme={scheme} shades={theme[scheme]} />
        ))}
      </div>
      {adjusted && (
        <p className="text-xs text-ink-muted">{t("settings.branding.color.adjusted")}</p>
      )}
    </div>
  );
}

function SchemeSample({ scheme, shades }: { scheme: Scheme; shades: BrandShades }) {
  const { t } = useTranslation();
  const variant = scheme === "light" ? "light" : "dark";
  return (
    <div className={cn("grid gap-2.5 rounded-control border border-line p-3.5", FRAMES[variant])}>
      <span className="text-xs">{t(`settings.branding.color.on.${scheme}`)}</span>
      <span
        className="inline-flex h-8 w-fit items-center rounded-lg px-3 text-xs font-extrabold"
        style={{ backgroundColor: shades.brand, color: shades.brandInk }}
      >
        {t("settings.branding.color.sampleButton")}
      </span>
      <span className="text-[13px] font-bold" style={{ color: shades.brand }}>
        {t("settings.branding.color.sampleLink")}
      </span>
    </div>
  );
}
