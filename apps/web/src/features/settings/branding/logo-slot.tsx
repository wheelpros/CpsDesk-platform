import { LOGO_MAX_UPLOAD_BYTES, type LogoVariant } from "@cpsdesk/contracts";
import { ImageUp, Trash2 } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { cn } from "@/shared/lib/cn";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { brandingApi } from "./branding-api";
import { useBrandingChange } from "./use-branding-change";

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
  const upload = useBrandingChange(
    (file: File) => brandingApi.uploadLogo(variant, file),
    () => toast.success(t("settings.branding.logos.saved")),
  );
  const remove = useBrandingChange(
    () => brandingApi.removeLogo(variant),
    () => toast.warning(t("settings.branding.logos.removed")),
  );
  const failure = upload.error ?? remove.error;

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > LOGO_MAX_UPLOAD_BYTES) {
      toast.error(t("settings.branding.logos.tooBig"));
      return;
    }
    upload.mutate(file);
  };

  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold">{t(`settings.branding.logos.${variant}`)}</p>
      <div
        className={cn(
          "grid h-32 place-items-center rounded-control border border-line p-4",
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
          pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={upload.isPending}
          aria-busy={upload.isPending}
          onClick={() => input.current?.click()}
        >
          <ImageUp aria-hidden />
          {t(url ? "settings.branding.logos.replace" : "settings.branding.logos.upload")}
        </Button>
        {url && (
          <Button
            variant="soft"
            size="sm"
            disabled={remove.isPending}
            onClick={() => remove.mutate(undefined)}
          >
            <Trash2 aria-hidden />
            {t("settings.branding.logos.remove")}
          </Button>
        )}
      </div>
      {failure && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(failure, t, {
            413: "settings.branding.logos.tooBig",
            415: "settings.branding.logos.wrongType",
            400: "settings.branding.logos.wrongType",
          })}
        </p>
      )}
      <p className="text-xs text-ink-muted">{t("settings.branding.logos.hint")}</p>
    </div>
  );
}
