import type { LogoVariant } from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { FileUploadTile } from "@/shared/ui/files/tiles/file-upload-tile";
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
  const logo = useLogoActions(variant);

  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold">{t(`settings.branding.logos.${variant}`)}</p>
      {url && (
        <div
          className={cn(
            "flex h-32 items-center justify-center overflow-hidden rounded-control border border-line p-4",
            FRAMES[variant],
          )}
        >
          <img
            src={url}
            alt={t("settings.branding.logos.alt", { name })}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
      <div className="grid gap-2 justify-items-start">
        <div className="w-44 max-w-full">
          <FileUploadTile
            kind="images"
            label={t(url ? "settings.branding.logos.replace" : "settings.branding.logos.upload")}
            inputLabel={t(`settings.branding.logos.${variant}`)}
            hint={t("settings.branding.logos.hint")}
            accept={ACCEPT}
            disabled={logo.isUploading || logo.isRemoving}
            onPick={(files) => logo.pick(files?.[0])}
          />
        </div>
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
    </div>
  );
}
