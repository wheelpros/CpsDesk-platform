import { Link, useNavigate } from "@tanstack/react-router";
import type { StaffPhase } from "@cpsdesk/contracts";
import { ChevronLeft, ChevronRight, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Markdown from "react-markdown";
import { useFormatDate } from "@/shared/lib/dates";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { DeletePhaseDialog } from "../delete-phase-dialog";
import { FileList } from "../file-list";
import { Lightbox, PictureButton, PictureGrid } from "../lightbox";
import { DoneBadge, VisibilityBadge } from "../project-labels";
import { AssignedTable } from "./assigned-table";

/** A phase for staff, as the original project-task-details.html. */
export function StaffPhaseView({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const formatDate = useFormatDate();
  const [deleting, setDeleting] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const toPhase = (phaseId: string | null) =>
    phaseId
      ? { to: "/projects/$id/phases/$phaseId" as const, params: { id: phase.projectId, phaseId } }
      : null;

  return (
    <section>
      <PageHeader
        title={phase.title}
        description={<bdi>{phase.clientName}</bdi>}
        back={{
          to: "/projects/$id",
          params: { id: phase.projectId },
          label: t("projects.backToProject"),
        }}
        actions={
          <>
            <nav
              aria-label={t("projects.phasePage.position")}
              className="flex items-center gap-1.5"
            >
              <StepLink
                target={toPhase(phase.position.previousId)}
                label={t("projects.phasePage.previous")}
              >
                <ChevronLeft className="rtl:rotate-180" aria-hidden />
              </StepLink>
              <span className="px-1 text-[13px] text-ink-muted tabular-nums">
                {t("projects.phasePage.of", {
                  index: phase.position.index,
                  total: phase.position.total,
                })}
              </span>
              <StepLink
                target={toPhase(phase.position.nextId)}
                label={t("projects.phasePage.next")}
              >
                <ChevronRight className="rtl:rotate-180" aria-hidden />
              </StepLink>
            </nav>
            {phase.can.edit && (
              <Link
                to="/projects/$id/phases/$phaseId/edit"
                params={{ id: phase.projectId, phaseId: phase.id }}
                className={buttonVariants()}
              >
                <Pencil aria-hidden />
                {t("projects.phasePage.edit")}
              </Link>
            )}
            {phase.can.delete && (
              <Button variant="secondary" onClick={() => setDeleting(true)}>
                <Trash2 aria-hidden />
                {t("projects.delete")}
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-5.5 wide:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-5.5">
          <Card aria-labelledby="phase-overview">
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
              <h2 id="phase-overview" className="text-xl font-extrabold">
                <bdi>{phase.title}</bdi>
              </h2>
              {phase.description ? (
                <div
                  className="rich-text text-[14px] leading-relaxed"
                  // Sanitised by the API on the way in (U-03); this is that stored markup.
                  dangerouslySetInnerHTML={{ __html: phase.description }}
                />
              ) : (
                <p className="text-ink-muted">{t("projects.phasePage.noDescription")}</p>
              )}
            </div>
          </Card>
          <Panel id="phase-client-files" title={t("projects.phaseForm.clientFiles")}>
            <FileList files={phase.clientFiles} empty={t("projects.phasePage.noFiles")} />
          </Panel>
          <Panel id="phase-team-files" title={t("projects.phaseForm.teamFiles")}>
            <FileList files={phase.teamFiles} empty={t("projects.phasePage.noFiles")} />
          </Panel>
          <Panel id="phase-gallery" title={t("projects.phaseForm.gallery")}>
            {phase.gallery.length ? (
              <PictureGrid pictures={phase.gallery} label={t("projects.phaseForm.gallery")} />
            ) : (
              <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noPictures")}</p>
            )}
          </Panel>
          <Card aria-labelledby="phase-assigned">
            <CardHeader>
              <CardTitle id="phase-assigned">{t("projects.phaseForm.assigned")}</CardTitle>
            </CardHeader>
            <AssignedTable phase={phase} />
          </Card>
        </div>
        <div className="grid content-start gap-5.5">
          <Panel id="phase-facts" title={t("projects.phasePage.facts")}>
            <dl className="grid gap-3 text-[13px]">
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
              <Fact label={t("projects.phaseForm.link")}>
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
          </Panel>
          <Panel id="phase-teammates" title={t("projects.phaseForm.teammates")}>
            {phase.teammates.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {phase.teammates.map((person) => (
                  <li key={person.id}>
                    <Badge variant="neutral">
                      <bdi>{person.name}</bdi>
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noTeam")}</p>
            )}
          </Panel>
          <Panel id="phase-notes" title={t("projects.phaseForm.notes")}>
            {phase.notes ? (
              <div className="rich-text text-[13px]">
                <Markdown allowedElements={MARKDOWN_ELEMENTS} unwrapDisallowed>
                  {phase.notes}
                </Markdown>
              </div>
            ) : (
              <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noNotes")}</p>
            )}
          </Panel>
        </div>
      </div>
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

function StepLink({
  target,
  label,
  children,
}: {
  target: { to: "/projects/$id/phases/$phaseId"; params: { id: string; phaseId: string } } | null;
  label: string;
  children: ReactNode;
}) {
  if (!target) {
    return (
      <span
        aria-disabled
        className={buttonVariants({
          variant: "secondary",
          size: "icon-sm",
          className: "opacity-50",
        })}
        aria-label={label}
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      {...target}
      aria-label={label}
      title={label}
      className={buttonVariants({ variant: "secondary", size: "icon-sm" })}
    >
      {children}
    </Link>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card aria-labelledby={id}>
      <CardHeader className="py-4">
        <CardTitle id={id}>{title}</CardTitle>
      </CardHeader>
      <div className="px-4 py-4.5 tablet:px-6">{children}</div>
    </Card>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
