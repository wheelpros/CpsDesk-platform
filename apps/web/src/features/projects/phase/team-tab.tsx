import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";
import { PhaseNotes } from "./phase-notes";
import { TeamPeople } from "./team-people";

/** What only the agency sees: who works on it and how far each is, the brief, and the team's files. */
export function TeamTab({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const hasMedia = phase.gallery.length > 0 || phase.teamFiles.length > 0;
  return (
    <div className="grid gap-4 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-5.5">
      <div className="grid content-start gap-4 wide:gap-5.5">
        <DetailPanel id="phase-people" title={t("projects.phaseForm.people")}>
          <TeamPeople phase={phase} />
        </DetailPanel>
        {hasMedia && (
          <DetailPanel id="phase-team-media" title={t("projects.phasePage.teamMedia")}>
            <div className="grid gap-4">
              {phase.gallery.length > 0 && (
                <PictureGrid pictures={phase.gallery} label={t("projects.phaseForm.teamImages")} />
              )}
              {phase.teamFiles.length > 0 && <FileList files={phase.teamFiles} empty="" />}
            </div>
          </DetailPanel>
        )}
      </div>
      <DetailPanel id="phase-brief" title={t("projects.phasePage.brief")} className="self-start">
        <div className="grid gap-4 text-[13px]">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <DetailFact label={t("projects.phaseForm.priority")}>
              {t(`projects.priority.${phase.priority}`)}
            </DetailFact>
          </dl>
          <div className="grid gap-1">
            <span className="text-xs text-ink-muted">{t("projects.phaseForm.notes")}</span>
            {phase.notes ? (
              <PhaseNotes notes={phase.notes} />
            ) : (
              <p>{t("projects.phasePage.noNotes")}</p>
            )}
          </div>
        </div>
      </DetailPanel>
    </div>
  );
}
