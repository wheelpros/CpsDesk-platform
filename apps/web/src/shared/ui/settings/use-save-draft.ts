import { useMutation } from "@tanstack/react-query";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { ImageDraft } from "@/shared/ui/image-field/use-image-draft";
import { toast } from "@/shared/ui/sonner";

interface SaveDraftOptions<Values extends FieldValues> {
  form: UseFormReturn<Values>;
  image: ImageDraft;
  /** Sends the fields and answers with them as saved. */
  saveFields: (values: Values) => Promise<Values>;
  uploadImage: (file: File) => Promise<unknown>;
  removeImage: () => Promise<unknown>;
  /** Reloads what shows the saved details. */
  refresh: () => Promise<unknown>;
  /** A field needs fixing before anything is sent. */
  onInvalid?: () => void;
}

/** One Save and one Undo for a page's fields and its image together. */
export function useSaveDraft<Values extends FieldValues>({
  form,
  image,
  saveFields,
  uploadImage,
  removeImage,
  refresh,
  onInvalid,
}: SaveDraftOptions<Values>) {
  const { t } = useTranslation();
  const fieldsChanged = form.formState.isDirty;

  const save = useMutation({
    mutationFn: async (values: Values) => {
      // The fields settle first, so a refused image leaves only the image to try again.
      if (fieldsChanged) form.reset(await saveFields(values));
      if (!image.change) return;
      await ("file" in image.change ? uploadImage(image.change.file) : removeImage());
    },
    onSuccess: async () => {
      toast.success(t("shared.unsaved.saved"));
      // The new image stays on show until the saved one is there, so the old one never flashes back.
      await refresh();
      image.reset();
    },
    onError: refresh,
  });
  const submitFields = form.handleSubmit((values) => save.mutate(values), onInvalid);

  return {
    isDirty: fieldsChanged || image.change !== null,
    isPending: save.isPending,
    error: save.error,
    onSave: () => (fieldsChanged ? void submitFields() : save.mutate(form.getValues())),
    onUndo: () => {
      form.reset();
      image.reset();
      save.reset();
    },
  };
}
