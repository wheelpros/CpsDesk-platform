import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { saveChoice, type RecordingChoice } from "./recording-choice";
import { useSessionRecording } from "./use-session-recording";

const PRIVACY_URL = "https://www.microsoft.com/privacy/privacystatement";

/** Asks once per browser, above the page, on sites that record sessions. */
export function RecordingQuestion() {
  const { t } = useTranslation();
  const title = useId();
  const { projectId, choice } = useSessionRecording();
  if (!projectId || choice) return null;

  const answer = (next: RecordingChoice) => {
    saveChoice(next);
    toast.success(t(`sessionRecording.saved.${next}`));
  };

  return (
    <section
      aria-labelledby={title}
      className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-panel border border-line bg-surface px-4 py-3 text-sm text-ink"
    >
      <div className="min-w-0 flex-1 basis-80">
        <h2 id={title} className="font-bold">
          {t("sessionRecording.question")}
        </h2>
        <p className="text-ink-muted">
          {t("sessionRecording.explanation")}{" "}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="text-ink underline">
            {t("sessionRecording.privacy")}
          </a>
        </p>
      </div>
      {/* Both answers look alike, so neither is pushed. */}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => answer("declined")}>
          {t("sessionRecording.decline")}
        </Button>
        <Button variant="secondary" onClick={() => answer("allowed")}>
          {t("sessionRecording.allow")}
        </Button>
      </div>
    </section>
  );
}
