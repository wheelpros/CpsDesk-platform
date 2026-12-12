import type { LoginSlide } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ImageChange } from "@/shared/ui/image-picker";
import { toast } from "@/shared/ui/sonner";
import { slideErrorMessage } from "./slide-errors";
import { slidesApi } from "../slides-api";
import { useSlidesRefresh } from "../use-slides-refresh";

/** The slide dialog's values, what is missing once they try to save, and the save itself. */
export function useSlideForm(slide: LoginSlide | null, onDone: () => void) {
  const { t } = useTranslation();
  const refresh = useSlidesRefresh();
  const [title, setTitle] = useState(slide?.title ?? "");
  const [subtitle, setSubtitle] = useState(slide?.subtitle ?? "");
  const [hidden, setHidden] = useState(slide?.hidden ?? false);
  const [image, setImage] = useState<ImageChange>(null);
  const [tried, setTried] = useState(false);
  const file = image && "file" in image ? image.file : null;
  const missing = { title: tried && !title.trim(), image: tried && !slide && !file };

  const save = useMutation({
    mutationFn: () =>
      slide
        ? slidesApi.update(slide.id, { title, subtitle, hidden })
        : slidesApi.add({ title, subtitle }, file!),
    onSuccess: () => {
      toast.success(t(slide ? "settings.slides.saved" : "settings.slides.added"));
      refresh();
      onDone();
    },
  });

  const submit = () => {
    setTried(true);
    if (!title.trim() || (!slide && !file)) return;
    save.mutate();
  };

  const failure = save.isError ? slideErrorMessage(save.error, t) : null;

  return {
    values: { title, subtitle, hidden, image },
    set: { title: setTitle, subtitle: setSubtitle, hidden: setHidden, image: setImage },
    missing,
    failure,
    isSaving: save.isPending,
    submit,
  };
}
