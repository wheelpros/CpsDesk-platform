import type { ClientPhase } from "@cpsdesk/contracts";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Card } from "@/shared/ui/card";
import { FileList } from "@/shared/ui/file-list";
import { Lightbox, PictureButton, PictureGrid } from "@/shared/ui/lightbox";
import { ApprovalBadge } from "@/features/approvals/approval-badge";
import { DoneBadge } from "../project-labels";
import { PhaseAnswer } from "./phase-answer";

/**
 * A phase as the client sees it: picture, words, their pictures and files, the date
 * and the link, and their answer when the team asks for approval. Never the team, notes, team files or gallery.
 */
export function ClientPhaseDetail({ phase }: { phase: ClientPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const [coverOpen, setCoverOpen] = useState(false);
  return (
    <Card aria-labelledby={`phase-${phase.id}`}>
      {phase.cover && (
        <PictureButton
          picture={phase.cover}
          onOpen={() => setCoverOpen(true)}
          className="aspect-[21/9] rounded-none"
        />
      )}
      <div className="grid gap-4 px-4 py-5 tablet:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={`phase-${phase.id}`} className="text-lg font-extrabold">
            <bdi>{phase.title}</bdi>
          </h2>
          <span className="flex flex-wrap gap-1.5">
            <ApprovalBadge approval={phase.approval} />
            <DoneBadge done={phase.isComplete} />
          </span>
        </div>
        {phase.description && (
          <div
            className="rich-text text-[14px] leading-relaxed"
            // Sanitised by the API on the way in.
            dangerouslySetInnerHTML={{ __html: phase.description }}
          />
        )}
        <dl className="grid gap-3 text-[13px] tablet:grid-cols-2">
          <div className="grid gap-0.5">
            <dt className="text-xs text-ink-muted">{t("projects.phaseForm.date")}</dt>
            <dd className="font-bold">{phase.date ? formatDate(phase.date) : "—"}</dd>
          </div>
          <div className="grid gap-0.5">
            <dt className="text-xs text-ink-muted">{t("projects.phaseForm.link")}</dt>
            <dd className="font-bold">
              {phase.link ? (
                <a
                  href={phase.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-brand underline"
                >
                  <span dir="ltr" className="break-all">
                    {phase.link}
                  </span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
        </dl>
        {phase.clientImages.length > 0 && (
          <PictureGrid pictures={phase.clientImages} label={t("projects.phaseForm.images")} />
        )}
        <section aria-labelledby={`phase-${phase.id}-files`} className="grid gap-2">
          <h3 id={`phase-${phase.id}-files`} className="text-[13px] font-bold">
            {t("projects.clientView.files")}
          </h3>
          <FileList files={phase.clientFiles} empty={t("projects.phasePage.noFiles")} />
        </section>
        <PhaseAnswer phase={phase} />
      </div>
      {phase.cover && (
        <Lightbox picture={coverOpen ? phase.cover : null} onClose={() => setCoverOpen(false)} />
      )}
    </Card>
  );
}
