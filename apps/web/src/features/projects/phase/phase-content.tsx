import type { StaffPhase } from "@cpsdesk/contracts";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { DoneBadge, VisibilityBadge } from "../project-labels";

/** What the client sees of a phase, laid out like a content post: pictures, words, link, files. */
export function PhaseContent({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4">
      <PhaseFacts phase={phase} />
      {phase.clientImages.length > 0 && (
        <PictureGrid pictures={phase.clientImages} label={t("projects.phaseForm.clientImages")} />
      )}
      {phase.description ? (
        <div
          className="rich-text text-[14px] leading-relaxed"
          // Sanitised by the API on the way in; this is that stored markup.
          dangerouslySetInnerHTML={{ __html: phase.description }}
        />
      ) : (
        <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noDescription")}</p>
      )}
      {phase.link && (
        <a
          href={phase.link}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex max-w-full items-center gap-1.5 text-[13px] font-bold text-brand underline"
        >
          <ExternalLink className="size-4 shrink-0" aria-hidden />
          <span dir="ltr" className="truncate">
            {phase.link}
          </span>
        </a>
      )}
      {phase.clientFiles.length > 0 && (
        <section aria-labelledby="phase-client-files" className="grid gap-2">
          <h3 id="phase-client-files" className="text-[13px] font-bold">
            {t("projects.phaseForm.clientFiles")}
          </h3>
          <FileList files={phase.clientFiles} empty="" />
        </section>
      )}
    </div>
  );
}

/** Where the phase stands and when it happens; the client is already in the page header. */
function PhaseFacts({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <VisibilityBadge visibility={phase.visibility} />
        <DoneBadge done={phase.isComplete} />
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
        <span className="tabular-nums">
          {phase.date ? formatDate(phase.date) : t("projects.phases.noDate")}
          {phase.date && phase.time && (
            <>
              {" "}
              <span dir="ltr">{phase.time}</span>
            </>
          )}
        </span>
      </p>
    </div>
  );
}
