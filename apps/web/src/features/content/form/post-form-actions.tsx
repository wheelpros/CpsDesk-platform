import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { nextStep, previousStep, type PostStep } from "./model/post-steps";

interface PostFormActionsProps {
  step: PostStep;
  onStep: (step: PostStep) => void;
  postId?: string;
  saveLabel: string;
  disabled: boolean;
}

/** Back or cancel at the start; save, and next until the last step. Pinned to the bottom on phones. */
export function PostFormActions({
  step,
  onStep,
  postId,
  saveLabel,
  disabled,
}: PostFormActionsProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const previous = previousStep(step);
  const next = nextStep(step);
  return (
    <div className="flex items-center gap-2 border-t border-line bg-canvas py-3 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-20 max-tablet:px-4">
      {previous ? (
        <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
          <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
          {t("content.form.back")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          onClick={() => void navigate({ to: "/content", search: { open: postId } })}
        >
          {t("shared.cancel")}
        </Button>
      )}
      <div className="ms-auto flex items-center gap-2">
        {next ? (
          <>
            <Button type="submit" variant="secondary" disabled={disabled}>
              {saveLabel}
            </Button>
            <Button type="button" onClick={() => onStep(next)}>
              {t("content.form.next")}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          </>
        ) : (
          <Button type="submit" disabled={disabled}>
            {saveLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
