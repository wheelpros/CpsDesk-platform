import { Camera } from "lucide-react";
import { useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { PHOTO_INPUT_ACCEPT } from "./photo-file";
import type { PhotoChange } from "./use-photo-change";

interface PhotoActionsProps {
  photo: PhotoChange;
  hasPhoto: boolean;
}

/** Change or remove the photo; once one is picked, save it or undo. */
export function PhotoActions({ photo, hasPhoto }: PhotoActionsProps) {
  const { t } = useTranslation();
  const ruleId = useId();
  return (
    <div className="grid gap-1.5 tablet:justify-items-end">
      <div className="flex flex-wrap gap-2">
        {photo.isPicked ? (
          <>
            <Button disabled={photo.isPending} aria-busy={photo.isPending} onClick={photo.save}>
              {t("profile.photo.save")}
            </Button>
            <Button variant="soft" disabled={photo.isPending} onClick={photo.undo}>
              {t("profile.undo")}
            </Button>
          </>
        ) : (
          <>
            <ChangePhotoButton photo={photo} describedBy={ruleId} />
            {hasPhoto && (
              <Button variant="ghost" disabled={photo.isPending} onClick={photo.remove}>
                {t("profile.photo.remove")}
              </Button>
            )}
          </>
        )}
      </div>
      <p id={ruleId} className="text-xs text-ink-muted">
        {t("profile.photo.rule")}
      </p>
      {photo.failure && (
        <p role="alert" className="text-[13px] text-danger">
          {photo.failure}
        </p>
      )}
    </div>
  );
}

function ChangePhotoButton({ photo, describedBy }: { photo: PhotoChange; describedBy: string }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept={PHOTO_INPUT_ACCEPT}
        onChange={(event) => {
          photo.pick(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      <Button
        variant="secondary"
        disabled={photo.isPending}
        aria-describedby={describedBy}
        onClick={() => input.current?.click()}
      >
        <Camera aria-hidden />
        {t("profile.photo.change")}
      </Button>
    </>
  );
}
