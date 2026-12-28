import type { StaffPost } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { MemberRow } from "@/shared/team/member/member-row";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";

/** What only the agency sees: who works on it and how far each is, then the team's files. */
export function TeamTab({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  const hasMedia = post.teamImages.length > 0 || post.teamFiles.length > 0;
  return (
    <div className="grid gap-4 wide:gap-5.5">
      <DetailPanel id="post-people" title={t("workTeam.members")}>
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

/** Each person with their progress, estimate and note; all of it changes on the Edit page. */
function TeamPeople({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  if (post.teammates.length === 0) {
    return <p className="text-[13px] text-ink-muted">{t("content.details.noPeople")}</p>;
  }
  return (
    <ul className="grid gap-2">
      {post.teammates.map((person) => (
        <MemberRow
          key={person.id}
          member={person}
          role={person.role && t(`roles.${person.role}`)}
        />
      ))}
    </ul>
  );
}
