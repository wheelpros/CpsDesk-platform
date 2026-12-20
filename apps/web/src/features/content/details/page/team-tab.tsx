import type { StaffPost } from "@cpsdesk/contracts";
import { Clock } from "lucide-react";
import { formatEstimate, summarizeEstimates } from "../own-part/estimate-duration";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { OwnNote } from "../own-part/own-note";
import { OwnStatusSelect } from "../own-part/own-status-select";
import { WorkStatusPill } from "../own-part/work-status-pill";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";

/** What only the agency sees: who works on it and how far each is, the brief, and the team's files. */
export function TeamTab({ post }: { post: StaffPost }) {
  const { t, i18n } = useTranslation();
  const estimates = summarizeEstimates(post.teammates);
  const hasMedia = post.teamImages.length > 0 || post.teamFiles.length > 0;
  return (
    <div className="grid gap-4 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-5.5">
      <div className="grid content-start gap-4 wide:gap-5.5">
        <DetailPanel id="post-people" title={t("content.form.people")}>
          <TeamPeople post={post} />
        </DetailPanel>
        {hasMedia && (
          <DetailPanel id="post-team-media" title={t("content.details.teamMedia")}>
            <div className="grid gap-4">
              {post.teamImages.length > 0 && (
                <PictureGrid pictures={post.teamImages} label={t("content.details.teamImages")} />
              )}
              {post.teamFiles.length > 0 && <FileList files={post.teamFiles} empty="" />}
            </div>
          </DetailPanel>
        )}
      </div>
      <DetailPanel id="post-brief" title={t("content.details.brief")} className="self-start">
        <div className="grid gap-4 text-[13px]">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <DetailFact label={t("content.form.priority")}>
              {t(`content.priority.${post.priority}`)}
            </DetailFact>
            <DetailFact label={t("content.details.author")}>
              {post.author ? <bdi>{post.author}</bdi> : "—"}
            </DetailFact>
            {estimates.hasEstimates && (
              <DetailFact label={t("content.form.estimateTotal")}>
                <span className="block font-semibold tabular-nums">
                  {estimates.total > 0
                    ? formatEstimate(estimates.total, i18n.language)
                    : t("content.form.estimatePending")}
                </span>
              </DetailFact>
            )}
          </dl>
          <div className="grid gap-1">
            <span className="text-xs text-ink-muted">{t("content.form.notes")}</span>
            <p className="whitespace-pre-line">
              {post.notes ? <bdi>{post.notes}</bdi> : t("content.details.noNotes")}
            </p>
          </div>
        </div>
      </DetailPanel>
    </div>
  );
}

/** Each person with their progress; the viewer sets their own, and the author sets anyone's in the form. */
function TeamPeople({ post }: { post: StaffPost }) {
  const { t, i18n } = useTranslation();
  const me = useSignedInUser();
  if (post.teammates.length === 0) {
    return <p className="text-[13px] text-ink-muted">{t("content.details.noPeople")}</p>;
  }
  return (
    <ul className="grid gap-2">
      {post.teammates.map((person) => {
        const mine = person.id === me.id && post.can.setOwnStatus;
        return (
          <li key={person.id} className="grid gap-2 rounded-control bg-canvas px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <Avatar className="size-8">
                {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
                <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1">
                <bdi className="truncate text-[13px] font-bold">{person.name}</bdi>
                {person.role && (
                  <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>
                )}
              </div>
              {mine ? (
                <OwnStatusSelect
                  postId={post.id}
                  status={person.status}
                  requireEstimate={person.requireEstimate}
                  minutes={person.estimateMinutes}
                />
              ) : (
                <WorkStatusPill status={person.status} />
              )}
            </div>
            {person.assignmentNote && (
              <p className="whitespace-pre-wrap text-sm">
                <strong>{t("content.form.assignmentNote")} </strong>
                <bdi>{person.assignmentNote}</bdi>
              </p>
            )}
            {(person.estimateMinutes !== null || person.requireEstimate) && (
              <p className="flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
                <Clock aria-hidden className="size-3.5 shrink-0" />
                {person.estimateMinutes === null ? (
                  t("content.form.estimatePending")
                ) : (
                  <>
                    <span>{t("content.form.estimateLabel")}</span>
                    <bdi className="font-semibold text-ink">
                      {formatEstimate(person.estimateMinutes, i18n.language)}
                    </bdi>
                  </>
                )}
              </p>
            )}
            {mine ? (
              <OwnNote postId={post.id} note={person.workNote} />
            ) : (
              person.workNote && (
                <p className="text-[13px] whitespace-pre-line text-ink-muted">
                  <bdi>{person.workNote}</bdi>
                </p>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}
