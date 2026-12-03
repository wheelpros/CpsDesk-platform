import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import type { SaveIntent } from "./model/post-form-schema";
import { nextStep, previousStep } from "@/shared/ui/form-steps/steps";
import { POST_STEPS, type PostStep } from "./model/post-steps";

interface PostFormActionsProps {
  step: PostStep;
  onStep: (step: PostStep) => void;
  postId?: string;
  canPublish: boolean;
  /** The post is already out or scheduled: saving keeps it that way. */
  published: boolean;
  /** A date is picked, so publishing schedules it. */
  scheduled: boolean;
  onSave: (intent: SaveIntent) => void;
  disabled: boolean;
}

/**
 * Back or cancel at the start. Before the last step: save as it stands, and
 * next. On the last step publishers choose a draft or publishing. Pinned to
 * the bottom on phones.
 */
export function PostFormActions(props: PostFormActionsProps) {
  const { step, onStep, postId, canPublish, published, scheduled, onSave, disabled } = props;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const previous = previousStep(POST_STEPS, step);
  const next = nextStep(POST_STEPS, step);
  const publishLabel = t(
    published && !scheduled
      ? "content.form.saveChanges"
      : scheduled
        ? "content.form.schedule"
        : "content.form.publish",
  );
  const draftButton = (variant: "secondary" | "primary") => (
    <Button type="button" variant={variant} disabled={disabled} onClick={() => onSave("draft")}>
      {t("content.form.saveDraft")}
    </Button>
  );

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
          onClick={() =>
            void navigate(
              postId ? { to: "/content/$id", params: { id: postId } } : { to: "/content" },
            )
          }
        >
          {t("shared.cancel")}
        </Button>
      )}
      <div className="ms-auto flex items-center gap-2">
        {next ? (
          <>
            {published ? (
              <Button
                type="button"
                variant="secondary"
                disabled={disabled}
                onClick={() => onSave("publish")}
              >
                {t("content.form.saveChanges")}
              </Button>
            ) : (
              draftButton("secondary")
            )}
            <Button type="button" onClick={() => onStep(next)}>
              {t("content.form.next")}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          </>
        ) : canPublish ? (
          <>
            {draftButton("secondary")}
            <Button type="button" disabled={disabled} onClick={() => onSave("publish")}>
              {publishLabel}
            </Button>
          </>
        ) : (
          draftButton("primary")
        )}
      </div>
    </div>
  );
}
