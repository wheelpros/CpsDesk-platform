import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { releaseLabel, type SaveIntent, type Standing } from "./model/schedule";

interface KeepButtonProps {
  /** Published or scheduled already: saving keeps it that way. */
  isPublished: boolean;
  /** The client is asked to approve once it is saved. */
  isAsking: boolean;
  isPrimary?: boolean;
  pending: boolean;
}

/** Saves the work as it stands; also what Enter in a field does. */
export function KeepButton({ isPublished, isAsking, isPrimary, pending }: KeepButtonProps) {
  const { t } = useTranslation();
  const label = isPublished ? "saveChanges" : isAsking ? "saveAndAsk" : "saveDraft";
  return (
    <Button
      type="submit"
      variant={isPrimary ? "primary" : "secondary"}
      disabled={pending}
      aria-busy={pending}
    >
      {t(`workForm.${label}`)}
    </Button>
  );
}

interface FinishButtonsProps {
  before: Standing;
  /** Where publishing puts it, by the picked date and time. */
  after: Standing;
  isAsking: boolean;
  canPublish: boolean;
  /** "Publish post", "Schedule phase": the words that name what this is. */
  labels: { publish: string; schedule: string };
  onSave: (intent: SaveIntent) => void;
  pending: boolean;
}

/**
 * The last step's buttons. A draft is saved, published or sent to the client
 * for approval, one of them at a time; what is out is saved or taken back.
 */
export function FinishButtons(props: FinishButtonsProps) {
  const { before, after, isAsking, canPublish, labels, onSave, pending } = props;
  const isPublished = before !== "draft";
  if (!isPublished && (isAsking || !canPublish)) {
    return <KeepButton isPrimary isPublished={false} isAsking={isAsking} pending={pending} />;
  }
  if (!isPublished) {
    return (
      <>
        <KeepButton isPublished={false} isAsking={false} pending={pending} />
        <Button
          type="button"
          disabled={pending}
          aria-busy={pending}
          onClick={() => onSave("publish")}
        >
          {after === "scheduled" ? labels.schedule : labels.publish}
        </Button>
      </>
    );
  }
  return (
    <>
      {canPublish && <UnpublishButton onConfirm={() => onSave("draft")} pending={pending} />}
      <ReleaseButton {...props} />
    </>
  );
}

function ReleaseButton({ before, after, labels, pending }: FinishButtonsProps) {
  const { t } = useTranslation();
  const action = releaseLabel(before, after);
  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {action === "saveChanges" ? t("workForm.saveChanges") : labels[action]}
    </Button>
  );
}

/** Taking something back from the client is never one slip away. */
function UnpublishButton({ onConfirm, pending }: { onConfirm: () => void; pending: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" disabled={pending} onClick={() => setOpen(true)}>
        {t("workForm.unpublish.action")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t("workForm.unpublish.title")}
        description={t("workForm.unpublish.body")}
        confirmLabel={t("workForm.unpublish.action")}
        cancelLabel={t("shared.cancel")}
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </>
  );
}
