import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { usePreview } from "@/shared/ui/image-picker";
import { toast } from "@/shared/ui/sonner";
import { PROFILE, profileApi, TEAM } from "../profile-api";
import { photoProblem } from "./photo-file";

export type PhotoChange = ReturnType<typeof usePhotoChange>;

/** Pick a photo, see it, then save it or undo. Nothing is sent until Save. */
export function usePhotoChange() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const preview = usePreview(picked);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: PROFILE }),
      queryClient.invalidateQueries({ queryKey: TEAM }),
    ]);
  const upload = useMutation({
    mutationFn: profileApi.uploadPhoto,
    onSuccess: async () => {
      toast.success(t("profile.photo.saved"));
      // The preview stays until the saved photo is there, so the old one never flashes back.
      await refresh();
      setPicked(null);
    },
  });
  const remove = useMutation({
    mutationFn: profileApi.removePhoto,
    onSuccess: async () => {
      toast.warning(t("profile.photo.removed"));
      await refresh();
    },
  });

  function reset() {
    upload.reset();
    remove.reset();
    setProblem(null);
    setPicked(null);
  }

  function pick(file: File | undefined) {
    if (!file) return;
    reset();
    const why = photoProblem(file);
    if (why) setProblem(why);
    else setPicked(file);
  }

  function failure(): string | null {
    if (problem) return t(problem);
    if (upload.isError) {
      return errorMessage(upload.error, t, {
        413: "profile.photo.tooBig",
        415: "profile.photo.wrongType",
      });
    }
    return remove.isError ? errorMessage(remove.error, t) : null;
  }

  return {
    preview,
    isPicked: picked !== null,
    isPending: upload.isPending || remove.isPending,
    failure: failure(),
    pick,
    undo: reset,
    save: () => picked && upload.mutate(picked),
    remove: () => {
      reset();
      remove.mutate();
    },
  };
}
