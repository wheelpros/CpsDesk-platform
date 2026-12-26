import { useState } from "react";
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
import { useCloseGuard } from "@/shared/ui/use-close-guard";
import {
  COMPOSE_STEPS,
  EMPTY_DRAFT,
  stepErrors,
  type AnnouncementDraft,
  type ComposeStep,
  type DraftErrors,
} from "./announcement-draft";
import { AudienceStep } from "./audience-step";
import { ComposeSteps } from "./compose-steps";
import { MessageStep } from "./message-step";
import { ReviewStep } from "./review-step";
import { useSendAnnouncement } from "./use-send-announcement";

interface ComposeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Audience, message, review: a new announcement in three steps. */
export function ComposeDialog({ open, onOpenChange }: ComposeDialogProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<AnnouncementDraft>(EMPTY_DRAFT);
  const [step, setStep] = useState<ComposeStep>("audience");
  const [errors, setErrors] = useState<DraftErrors>({});
  const close = () => {
    onOpenChange(false);
    setDraft(EMPTY_DRAFT);
    setStep("audience");
    setErrors({});
  };
  const sending = useSendAnnouncement(close);
  const guard = useCloseGuard({ changed: draft !== EMPTY_DRAFT, close });
  const at = COMPOSE_STEPS.indexOf(step);
  const change = (next: Partial<AnnouncementDraft>) =>
    setDraft((current) => ({ ...current, ...next }));

  /** Moving forward checks every step on the way; going back never does. */
  const goTo = (target: ComposeStep) => {
    for (const passing of COMPOSE_STEPS.slice(0, COMPOSE_STEPS.indexOf(target))) {
      const found = stepErrors(draft, passing);
      if (Object.keys(found).length) {
        setErrors(found);
        setStep(passing);
        return;
      }
    }
    setErrors({});
    setStep(target);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : guard.requestClose())}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-140">
        <DialogHeader>
          <DialogTitle>{t("announcements.compose.heading")}</DialogTitle>
          <DialogDescription>{t("announcements.compose.subheading")}</DialogDescription>
        </DialogHeader>
        <ComposeSteps current={step} onStep={goTo} />
        {step === "audience" && <AudienceStep draft={draft} onChange={change} errors={errors} />}
        {step === "message" && <MessageStep draft={draft} onChange={change} errors={errors} />}
        {step === "review" && <ReviewStep draft={draft} />}
        <DialogFooter>
          {at > 0 && (
            <Button variant="secondary" onClick={() => goTo(COMPOSE_STEPS[at - 1]!)}>
              {t("announcements.compose.back")}
            </Button>
          )}
          {step === "review" ? (
            <Button disabled={sending.isPending} onClick={() => sending.mutate(draft)}>
              {t("announcements.compose.send")}
            </Button>
          ) : (
            <Button onClick={() => goTo(COMPOSE_STEPS[at + 1]!)}>
              {t("announcements.compose.next")}
            </Button>
          )}
        </DialogFooter>
        {guard.question}
      </DialogContent>
    </Dialog>
  );
}
