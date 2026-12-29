import type { LoginSlide } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { toast } from "@/shared/ui/sonner";
import { slidesApi } from "./slides-api";
import { useSlidesRefresh } from "./use-slides-refresh";

export function RemoveSlideButton({ slide }: { slide: LoginSlide }) {
  const { t } = useTranslation();
  const refresh = useSlidesRefresh();
  const [open, setOpen] = useState(false);
  const named = { title: isolate(slide.title) };
  const remove = useMutation({
    mutationFn: () => slidesApi.remove(slide.id),
    onSuccess: () => {
      toast.warning(t("settings.slides.removed", named));
      setOpen(false);
      refresh();
    },
  });
  const label = t("settings.slides.remove", named);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
      >
        <Trash2 aria-hidden />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) remove.reset();
        }}
        title={t("settings.slides.removeTitle")}
        description={t("settings.slides.removeBody", named)}
        confirmLabel={t("settings.slides.removeConfirm")}
        cancelLabel={t("shared.cancel")}
        variant="danger"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t)}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
