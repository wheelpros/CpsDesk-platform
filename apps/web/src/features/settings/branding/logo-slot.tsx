import type { LogoVariant } from "@cpsdesk/contracts";
import { ImageUp, Trash2 } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { useLogoActions } from "./use-logo-actions";

const ACCEPT = "image/png,image/jpeg,image/webp";

export const FRAMES: Record<LogoVariant, string> = {
  light: "bg-logo-frame-light text-logo-frame-light-ink",
  dark: "bg-logo-frame-dark text-logo-frame-dark-ink",
};

interface LogoSlotProps {
  variant: LogoVariant;
  url: string | null;
}

/** One logo on the background it is for, with Upload and Remove. A pick uploads at once. */
export function LogoSlot({ variant, url }: LogoSlotProps) {
  const { t } = useTranslation();
  const name = useAgencyName();
  const input = useRef<HTMLInputElement>(null);
  const logo = useLogoActions(variant);

  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold">{t(`settings.branding.logos.${variant}`)}</p>
      <div
        className={cn(
          "flex h-32 items-center justify-center overflow-hidden rounded-control border border-line p-4",
          FRAMES[variant],
        )}
      >
        {url ? (
          <img
            src={url}
            alt={t("settings.branding.logos.alt", { name })}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span className="text-[13px]">{t(`settings.branding.logos.empty.${variant}`)}</span>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          logo.pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={logo.isUploading}
          aria-busy={logo.isUploading}
          onClick={() => input.current?.click()}
        >
          <ImageUp aria-hidden />
          {t(url ? "settings.branding.logos.replace" : "settings.branding.logos.upload")}
        </Button>
        {url && (
          <Button variant="soft" size="sm" disabled={logo.isRemoving} onClick={logo.remove}>
            <Trash2 aria-hidden />
            {t("settings.branding.logos.remove")}
          </Button>
        )}
      </div>
      {logo.failure && (
        <p role="alert" className="text-[13px] text-danger">
          {logo.failure}
        </p>
      )}
      <p className="text-xs text-ink-muted">{t("settings.branding.logos.hint")}</p>
    </div>
  );
}
