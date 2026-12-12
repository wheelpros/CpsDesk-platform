import type { StaffPhase } from "@cpsdesk/contracts";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";
import { FileList } from "@/shared/ui/file-list";
import { Lightbox, PictureButton, PictureGrid } from "@/shared/ui/lightbox";
import { DetailPanel } from "@/shared/ui/detail-panel";

/** What the client sees of the phase: the cover, pictures and words, then their files at the side. */
export function PhaseTab({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const [coverOpen, setCoverOpen] = useState(false);
  const hasFiles = phase.clientFiles.length > 0;
  return (
    <div
      className={cn("grid gap-4 wide:gap-5.5", hasFiles && "wide:grid-cols-[minmax(0,1fr)_20rem]")}
    >
      <Card aria-label={t("projects.phasePage.tabs.phase")} className="self-start">
        {phase.cover && (
          <PictureButton
            picture={phase.cover}
            onOpen={() => setCoverOpen(true)}
            className="aspect-[21/9] rounded-none"
          />
        )}
        <div className="grid gap-4 px-4 py-5 tablet:px-6">
          {phase.clientImages.length > 0 && (
            <PictureGrid
              pictures={phase.clientImages}
              label={t("projects.phaseForm.clientImages")}
            />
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
        </div>
      </Card>
      {hasFiles && (
        <DetailPanel
          id="phase-client-files"
          title={t("projects.phaseForm.clientFiles")}
          className="self-start"
        >
          <FileList files={phase.clientFiles} empty="" />
        </DetailPanel>
      )}
      {phase.cover && (
        <Lightbox picture={coverOpen ? phase.cover : null} onClose={() => setCoverOpen(false)} />
      )}
    </div>
  );
}
