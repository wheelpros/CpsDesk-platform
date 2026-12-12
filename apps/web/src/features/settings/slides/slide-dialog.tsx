import {
  SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  SLIDE_SUBTITLE_MAX_LENGTH,
  SLIDE_TITLE_MAX_LENGTH,
  type LoginSlide,
} from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { ImagePicker, type ImageChange, type ImageLimit } from "@/shared/ui/image-picker";
import { Input } from "@/shared/ui/input";
import { SwitchRow } from "@/shared/ui/switch-row";
import { toast } from "@/shared/ui/sonner";
import { slidesApi } from "./slides-api";
import { useSlidesRefresh } from "./use-slides-refresh";

const SLIDE_LIMIT: ImageLimit = {
  maxBytes: SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  hint: "settings.slides.imageHint",
  tooBig: "settings.slides.imageTooBig",
};

interface SlideDialogProps {
  /** null adds a slide. */
  slide: LoginSlide | null;
  onClose: () => void;
}

/** A new slide (picture, title, subtitle), or an existing one's words and visibility. */
export function SlideDialog({ slide, onClose }: SlideDialogProps) {
  const { t } = useTranslation();
  const refresh = useSlidesRefresh();
  const [title, setTitle] = useState(slide?.title ?? "");
  const [subtitle, setSubtitle] = useState(slide?.subtitle ?? "");
  const [hidden, setHidden] = useState(slide?.hidden ?? false);
  const [image, setImage] = useState<ImageChange>(null);
  const [tried, setTried] = useState(false);
  const file = image && "file" in image ? image.file : null;
  const missing = { title: !title.trim(), image: !slide && !file };

  const save = useMutation({
    mutationFn: () =>
      slide
        ? slidesApi.update(slide.id, { title, subtitle, hidden })
        : slidesApi.add({ title, subtitle }, file!),
    onSuccess: () => {
      toast.success(t(slide ? "settings.slides.saved" : "settings.slides.added"));
      refresh();
      onClose();
    },
  });

  const submit = () => {
    setTried(true);
    if (missing.title || missing.image) return;
    save.mutate();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>
            {t(slide ? "settings.slides.editTitle" : "settings.slides.addTitle")}
          </DialogTitle>
          <DialogDescription>{t("settings.slides.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {!slide && (
            <div className="grid gap-1.5">
              <ImagePicker
                label={t("settings.slides.image")}
                currentUrl={null}
                change={image}
                onChange={setImage}
                limit={SLIDE_LIMIT}
              />
              {tried && missing.image && (
                <p role="alert" className="text-[13px] text-danger">
                  {t("settings.slides.imageRequired")}
                </p>
              )}
            </div>
          )}
          <FormField
            label={t("settings.slides.titleField")}
            error={tried && missing.title ? t("settings.slides.titleRequired") : undefined}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                value={title}
                maxLength={SLIDE_TITLE_MAX_LENGTH}
                onChange={(event) => setTitle(event.target.value)}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
              />
            )}
          </FormField>
          <FormField
            label={t("settings.slides.subtitleField")}
            hint={t("settings.slides.subtitleHint")}
          >
            {({ id, describedBy }) => (
              <Input
                id={id}
                dir="auto"
                value={subtitle}
                maxLength={SLIDE_SUBTITLE_MAX_LENGTH}
                onChange={(event) => setSubtitle(event.target.value)}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
          {slide && (
            <SwitchRow
              label={t("settings.slides.show")}
              hint={t("settings.slides.showHint")}
              checked={!hidden}
              onChange={(show) => setHidden(!show)}
            />
          )}
          {save.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {errorMessage(save.error, t, {
                409: "settings.slides.full",
                413: "settings.slides.imageTooBig",
                415: "projects.files.imageType",
              })}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(slide ? "settings.slides.save" : "settings.slides.addConfirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
