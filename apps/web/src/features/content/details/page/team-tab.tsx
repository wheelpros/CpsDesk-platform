import type { StaffPost } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { EstimateLine } from "@/shared/estimates/estimate-line";
import { OwnEstimate } from "@/shared/estimates/own-estimate";
import { contentApi } from "../../content-api";
import { OwnNote } from "../own-part/own-note";
import { OwnStatusSelect } from "../own-part/own-status-select";
import { useRefreshContent } from "../own-part/use-refresh-content";
import { WorkStatusPill } from "../own-part/work-status-pill";
import { DetailPanel } from "@/shared/ui/detail-panel";

/** What only the agency sees: who works on it and how far each is, and the team's files. */
export function TeamTab({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  const hasMedia = post.teamImages.length > 0 || post.teamFiles.length > 0;
  return (
    <div
      className={cn(
        "grid items-start gap-4 wide:gap-5.5",
        hasMedia && "wide:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]",
      )}
    >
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
  );
}

/** Each person with their progress; the viewer sets their own, and the author sets anyone's in the form. */
function TeamPeople({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const refresh = useRefreshContent();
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
                <OwnStatusSelect postId={post.id} part={person} />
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
            {mine ? (
              <OwnEstimate
                part={person}
                save={(minutes) => contentApi.setMyEstimate(post.id, minutes)}
                refresh={refresh}
              />
            ) : (
              <EstimateLine {...person} />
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
