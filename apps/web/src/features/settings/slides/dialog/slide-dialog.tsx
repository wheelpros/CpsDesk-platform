import {
  SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  SLIDE_SUBTITLE_MAX_LENGTH,
  SLIDE_TITLE_MAX_LENGTH,
  type LoginSlide,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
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
import { ImagePicker, type ImageLimit } from "@/shared/ui/image-picker";
import { Input } from "@/shared/ui/input";
import { SwitchRow } from "@/shared/ui/switch-row";
import { useSlideForm } from "./use-slide-form";

const SLIDE_LIMIT: ImageLimit = {
  maxBytes: SLIDE_IMAGE_MAX_UPLOAD_BYTES,
  hint: "settings.slides.imageHint",
  tooBig: "settings.slides.imageTooBig",
};

interface SlideDialogProps {
  /** null adds a slide. */
  slide: LoginSlide | null;
  onClose: () => void;
  onSaved: () => void;
}

/** A new slide (picture, title, subtitle), or an existing one's words and visibility. */
export function SlideDialog({ slide, onClose, onSaved }: SlideDialogProps) {
  const { t } = useTranslation();
  const form = useSlideForm(slide, onSaved);
  const { values, set, missing } = form;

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
            form.submit();
          }}
        >
          {!slide && (
            <div className="grid gap-1.5">
              <ImagePicker
                label={t("settings.slides.image")}
                currentUrl={null}
                change={values.image}
                onChange={set.image}
                limit={SLIDE_LIMIT}
              />
              {missing.image && <Alert>{t("settings.slides.imageRequired")}</Alert>}
            </div>
          )}
          <FormField
            label={t("settings.slides.titleField")}
            error={missing.title ? t("settings.slides.titleRequired") : undefined}
          >
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                value={values.title}
                maxLength={SLIDE_TITLE_MAX_LENGTH}
                onChange={(event) => set.title(event.target.value)}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
              />
            )}
          </FormField>
          <FormField
            label={t("settings.slides.subtitleField")}
            help={t("settings.slides.subtitleHint")}
          >
            {({ id, describedBy, placeholder }) => (
              <Input
                id={id}
                dir="auto"
                value={values.subtitle}
                maxLength={SLIDE_SUBTITLE_MAX_LENGTH}
                onChange={(event) => set.subtitle(event.target.value)}
                placeholder={placeholder}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
          {slide && (
            <SwitchRow
              label={t("settings.slides.show")}
              hint={t("settings.slides.showHint")}
              checked={!values.hidden}
              onChange={(show) => set.hidden(!show)}
            />
          )}
          {form.failure && <Alert>{form.failure}</Alert>}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={onClose}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={form.isSaving} aria-busy={form.isSaving}>
              {t(slide ? "settings.slides.save" : "settings.slides.addConfirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Alert({ children }: { children: string }) {
  return (
    <p role="alert" className="text-[13px] text-danger">
      {children}
    </p>
  );
}
