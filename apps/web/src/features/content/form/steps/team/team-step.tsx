import {
  CONTENT_FILE_LIMIT,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_TEAMMATE_LIMIT,
  type ContentFileKind,
  type ContentTeamOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { BriefFields } from "@/features/work-form/fields/brief-fields";
import { TeamMembersField } from "@/features/work-form/fields/team-members-field";
import { MediaFields } from "@/features/work-form/media-fields";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";

interface TeamStepProps {
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it and how far they are, the brief and working files. */
export function TeamStep({ people, post, files, onFiles, disabled }: TeamStepProps) {
  const { t } = useTranslation();
  // Changing the team is for publishers and the author; others edit the rest.
  const lockedTeam = post ? !post.can.manage : false;
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="team" copy="content.steps.team" />
      <FormCard id="post-people" title={t("content.form.people")}>
        <TeamMembersField
          people={people}
          saved={post?.teammates}
          limit={CONTENT_TEAMMATE_LIMIT}
          disabled={disabled || lockedTeam}
        />
      </FormCard>
      <FormCard>
        <BriefFields notesMaxLength={CONTENT_NOTES_MAX_LENGTH} disabled={disabled} />
      </FormCard>
      <FormCard>
        <MediaFields
          images={{
            title: t("content.form.images"),
            uploadLabel: t("projects.files.addImages"),
            existing: post?.teamImages ?? [],
            changes: files.team_image,
            onChange: onFiles("team_image"),
          }}
          files={{
            title: t("content.form.files"),
            uploadLabel: t("projects.files.addTeamFiles"),
            existing: post?.teamFiles ?? [],
            changes: files.team,
            onChange: onFiles("team"),
          }}
          limit={CONTENT_FILE_LIMIT}
          disabled={disabled}
        />
      </FormCard>
    </div>
  );
}
