import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { clarityProjectQuery } from "./clarity-project";
import { markNoticeSeen, wasNoticeSeen } from "./notice-seen";

const PRIVACY_URL = "https://cpsdesk.com/privacy/#portal-recordings";

/**
 * Tells people once per browser that the site records sessions, in the corner
 * where lines end. On phones it sits above the bars pinned to the bottom.
 */
export function RecordingNotice() {
  const { t } = useTranslation();
  const title = useId();
  const [seen, setSeen] = useState(wasNoticeSeen);
  const { data: project } = useQuery(clarityProjectQuery);
  if (!project || seen) return null;

  const close = () => {
    markNoticeSeen();
    setSeen(true);
  };

  return (
    <section
      aria-labelledby={title}
      className="fixed end-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 w-80 max-w-[calc(100%-2rem)] rounded-panel border border-line bg-surface p-4 text-[13px] text-ink shadow-dialog tablet:bottom-4"
    >
      <h2 id={title} className="text-sm font-bold">
        {t("sessionRecording.title")}
      </h2>
      <p className="mt-1 text-ink-muted">{t("sessionRecording.text")}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline">
          {t("sessionRecording.privacy")}
        </a>
        <Button variant="secondary" size="sm" onClick={close}>
          {t("sessionRecording.close")}
        </Button>
      </div>
    </section>
  );
}
