import { LOGO_MAX_UPLOAD_BYTES, type LogoVariant } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { brandingApi } from "./branding-api";
import { useBrandingChange } from "./use-branding-change";

/** Upload and remove for one logo, with the size check a pick gets before it uploads. */
export function useLogoActions(variant: LogoVariant) {
  const { t } = useTranslation();
  const upload = useBrandingChange(
    (file: File) => brandingApi.uploadLogo(variant, file),
    () => toast.success(t("settings.branding.logos.saved")),
  );
  const remove = useBrandingChange(
    () => brandingApi.removeLogo(variant),
    () => toast.warning(t("settings.branding.logos.removed")),
  );
  const failed = upload.error ?? remove.error;

  const pick = (file: File | undefined) => {
    if (!file) return;
    if (file.size > LOGO_MAX_UPLOAD_BYTES) {
      toast.error(t("settings.branding.logos.tooBig"));
      return;
    }
    upload.mutate(file);
  };

  return {
    pick,
    remove: () => remove.mutate(undefined),
    isUploading: upload.isPending,
    isRemoving: remove.isPending,
    failure: failed
      ? errorMessage(failed, t, {
          400: "settings.branding.logos.wrongType",
          413: "settings.branding.logos.tooBig",
          415: "settings.branding.logos.wrongType",
        })
      : null,
  };
}
