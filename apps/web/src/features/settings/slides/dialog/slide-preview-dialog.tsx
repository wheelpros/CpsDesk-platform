import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignOut } from "@/features/auth/use-session";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";

export function SlidePreviewDialog({ close }: { close: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const signOut = useSignOut();

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !signOut.isPending) close();
      }}
      title={t("settings.slides.previewTitle")}
      description={t("settings.slides.previewDescription")}
      confirmLabel={t("settings.slides.previewSignOut")}
      cancelLabel={t("settings.slides.previewStay")}
      pending={signOut.isPending}
      variant="primary"
      onConfirm={() =>
        signOut.mutate(undefined, {
          onSuccess: () => void navigate({ to: "/sign-in", replace: true }),
          onError: (error) => toast.error(errorMessage(error, t)),
        })
      }
    />
  );
}
