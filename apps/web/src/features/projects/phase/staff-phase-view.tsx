import { useNavigate } from "@tanstack/react-router";
import type { StaffPhase } from "@cpsdesk/contracts";
import { ExternalLink } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Markdown from "react-markdown";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/dates";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { FileList } from "@/shared/ui/file-list";
import { Lightbox, PictureButton, PictureGrid } from "@/shared/ui/lightbox";
import { DoneBadge, VisibilityBadge } from "../project-labels";
import { AssignedTable } from "./assigned-table";
import { EditPhaseLink, PhaseMenu, PhaseStepper, PhoneActionBar } from "./phase-nav";

/**
 * A phase for staff, as the original project-task-details.html. Two columns on
 * wide screens; on a phone one column in reading order (what it is, the
 * facts, who does what, then what's attached), with moving between phases
 * and editing in a bar at the bottom.
 */
export function StaffPhaseView({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [deleting, setDeleting] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const attached =
    phase.clientFiles.length +
    phase.clientImages.length +
    phase.teamFiles.length +
    phase.gallery.length;
  const menu = <PhaseMenu phase={phase} onDelete={() => setDeleting(true)} withEdit={isPhone} />;

  return (
    <section className={cn(isPhone && "pb-24")}>
      <PageHeader
        title={phase.title}
        description={<bdi>{phase.clientName}</bdi>}
        back={{
          to: "/projects/$id",
          params: { id: phase.projectId },
          label: t("projects.backToProject"),
        }}
        className={cn(isPhone && "mb-4 flex-nowrap")}
        actions={
          isPhone ? (
            menu
          ) : (
            <>
              <PhaseStepper phase={phase} />
              {phase.can.edit && <EditPhaseLink phase={phase} />}
              {menu}
            </>
          )
        }
      />
      {/* On a phone the two columns dissolve and `order` sets the reading order. */}
      <div className="flex flex-col gap-4 wide:grid wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-5.5">
        <div className="contents wide:grid wide:content-start wide:gap-5.5">
          <Card aria-label={t("projects.phasePage.overview")} className="order-1">
            {phase.cover && (
              <PictureButton
                picture={phase.cover}
                onOpen={() => setCoverOpen(true)}
                className="aspect-[21/9] rounded-none"
              />
            )}
            <div className="grid gap-3 px-4 py-5 tablet:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <VisibilityBadge visibility={phase.visibility} />
                <DoneBadge done={phase.isComplete} />
              </div>
              {phase.description ? (
                <div
                  className="rich-text text-[14px] leading-relaxed"
                  // Sanitised by the API on the way in; this is that stored markup.
                  dangerouslySetInnerHTML={{ __html: phase.description }}
                />
              ) : (
                <p className="text-ink-muted">{t("projects.phasePage.noDescription")}</p>
              )}
            </div>
          </Card>
          <Card aria-labelledby="phase-assigned" className="order-3">
            <CardHeader className="py-4">
              <CardTitle id="phase-assigned">{t("projects.phaseForm.assigned")}</CardTitle>
            </CardHeader>
            <AssignedTable phase={phase} />
          </Card>
          {attached === 0 ? (
            <p className="order-4 rounded-panel bg-surface px-4 py-4 text-[13px] text-ink-muted shadow-card tablet:px-6 dark:border dark:border-line dark:shadow-none">
              {t("projects.phasePage.nothingAttached")}
            </p>
          ) : (
            <>
              {(phase.clientFiles.length > 0 || phase.clientImages.length > 0) && (
                <Panel
                  id="phase-client-files"
                  title={t("projects.phaseForm.clientFiles")}
                  className="order-4"
                >
                  <div className="grid gap-4">
                    {phase.clientImages.length > 0 && (
                      <PictureGrid
                        pictures={phase.clientImages}
                        label={t("projects.phaseForm.clientImages")}
                      />
                    )}
                    {phase.clientFiles.length > 0 && (
                      <FileList files={phase.clientFiles} empty="" />
                    )}
                  </div>
                </Panel>
              )}
              {(phase.teamFiles.length > 0 || phase.gallery.length > 0) && (
                <Panel
                  id="phase-team-files"
                  title={t("projects.phaseForm.filesAndGalleries")}
                  className="order-4"
                >
                  <div className="grid gap-4">
                    {phase.teamFiles.length > 0 && <FileList files={phase.teamFiles} empty="" />}
                    {phase.gallery.length > 0 && (
                      <PictureGrid
                        pictures={phase.gallery}
                        label={t("projects.phaseForm.teamImages")}
                      />
                    )}
                  </div>
                </Panel>
              )}
            </>
          )}
        </div>
        <div className="contents wide:grid wide:content-start wide:gap-5.5">
          <Panel id="phase-facts" title={t("projects.phasePage.facts")} className="order-2">
            <Facts phase={phase} />
          </Panel>
          {phase.notes && (
            <Panel id="phase-notes" title={t("projects.phaseForm.notes")} className="order-5">
              <div className="rich-text text-[13px]">
                <Markdown allowedElements={MARKDOWN_ELEMENTS} unwrapDisallowed>
                  {phase.notes}
                </Markdown>
              </div>
            </Panel>
          )}
        </div>
      </div>
      {isPhone && <PhoneActionBar phase={phase} />}
      {phase.cover && (
        <Lightbox picture={coverOpen ? phase.cover : null} onClose={() => setCoverOpen(false)} />
      )}
      <DeletePhaseDialog
        projectId={phase.projectId}
        phase={phase}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => void navigate({ to: "/projects/$id", params: { id: phase.projectId } })}
      />
    </section>
  );
}

/** Notes are Markdown; only plain text structure renders, never raw HTML or images. */
const MARKDOWN_ELEMENTS = [
  "p",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "code",
  "pre",
  "a",
  "br",
  "hr",
];

/** Date, visibility, priority and due date two by two; the link gets a row of its own. */
function Facts({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
      <Fact label={t("projects.phaseForm.date")}>
        {phase.date
          ? `${formatDate(phase.date)}${phase.time ? ` · ${phase.time}` : ""}`
          : t("projects.phases.noDate")}
      </Fact>
      <Fact label={t("projects.phasePage.visibility")}>
        {t(`projects.visibility.${phase.visibility}`)}
      </Fact>
      <Fact label={t("projects.phaseForm.priority")}>
        {t(`projects.priority.${phase.priority}`)}
      </Fact>
      <Fact label={t("projects.phaseForm.dueDate")}>
        {phase.dueDate ? formatDate(phase.dueDate) : "—"}
      </Fact>
      <Fact label={t("projects.phaseForm.link")} wide>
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
      </Fact>
    </dl>
  );
}

function Panel({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card aria-labelledby={id} className={className}>
      <CardHeader className="py-4">
        <CardTitle id={id}>{title}</CardTitle>
      </CardHeader>
      <div className="px-4 py-4.5 tablet:px-6">{children}</div>
    </Card>
  );
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-0.5", wide && "col-span-2")}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
