import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { FileUploadTile } from "@/shared/ui/files/tiles/file-upload-tile";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { PHOTO_INPUT_ACCEPT, photoProblem } from "./photo-file";
import { PROFILE, profileApi, TEAM } from "../profile-api";
import { ProfileCard } from "../profile-card";

interface PhotoCardProps {
  name: string;
  photoUrl: string | null;
}

/** Pick a photo, see it, then save it or undo. Nothing is sent until Save. */
export function PhotoCard({ name, photoUrl }: PhotoCardProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const preview = usePreviewUrl(picked);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: PROFILE }),
      queryClient.invalidateQueries({ queryKey: TEAM }),
    ]);
  const upload = useMutation({
    mutationFn: profileApi.uploadPhoto,
    onSuccess: async () => {
      toast.success(t("profile.photo.saved"));
      setPicked(null);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: profileApi.removePhoto,
    onSuccess: async () => {
      toast.warning(t("profile.photo.removed"));
      await refresh();
    },
  });

  function pick(file: File | undefined) {
    upload.reset();
    if (!file) return;
    const why = photoProblem(file);
    setProblem(why);
    setPicked(why ? null : file);
  }

  function undo() {
    setPicked(null);
    setProblem(null);
  }

  const failure = problem
    ? t(problem)
    : upload.isError
      ? errorMessage(upload.error, t, {
          413: "profile.photo.tooBig",
          415: "profile.photo.wrongType",
        })
      : null;

  return (
    <ProfileCard title={t("profile.photo.title")} hint={t("profile.photo.hint")}>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar size="lg">
          {(preview ?? photoUrl) && <AvatarImage src={preview ?? photoUrl!} alt="" />}
          <AvatarFallback>{initialOf(name)}</AvatarFallback>
        </Avatar>
        <div className="grid gap-1.5">
          {!picked && (
            <div className="w-44 max-w-full">
              <FileUploadTile
                kind="images"
                label={t("profile.photo.change")}
                hint={t("profile.photo.rule")}
                accept={PHOTO_INPUT_ACCEPT}
                disabled={remove.isPending}
                onPick={(files) => pick(files?.[0])}
              />
            </div>
          )}{" "}
          <div className="flex flex-wrap gap-2">
            {picked ? (
              <>
                <Button
                  size="sm"
                  disabled={upload.isPending}
                  aria-busy={upload.isPending}
                  onClick={() => upload.mutate(picked)}
                >
                  {t("profile.photo.save")}
                </Button>
                <Button size="sm" variant="soft" onClick={undo}>
                  {t("profile.photo.undo")}
                </Button>
              </>
            ) : (
              <>
                {photoUrl && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate()}
                  >
                    {t("profile.photo.remove")}
                  </Button>
                )}
              </>
            )}
          </div>
          {failure && (
            <p role="alert" className="text-[13px] text-danger">
              {failure}
            </p>
          )}
        </div>
      </div>
    </ProfileCard>
  );
}

/** An object URL for the picked file, released when it changes or the card goes. */
function usePreviewUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setUrl(null);
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url;
}
