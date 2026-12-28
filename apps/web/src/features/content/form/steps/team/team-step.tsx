import {
  CONTENT_FILE_LIMIT,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_TEAMMATE_LIMIT,
  type ContentFileKind,
  type ContentTeamOptions,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { BriefFields } from "@/features/work-form/fields/brief-fields";
import { TeamMembersField } from "@/features/work-form/fields/team-members-field";
import { InputOwners } from "@/features/work-form/inputs/input-owners";
import type { InputRow } from "@/features/work-form/inputs/input-rows";
import { InputsProgress } from "@/features/work-form/inputs/inputs-progress";
import { MediaFields } from "@/features/work-form/media-fields";
import type { OwnMember } from "@/features/work-form/own-part/editor/own-member";
import { OwnMemberFields } from "@/features/work-form/own-part/editor/own-member-fields";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";

interface TeamStepProps {
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  inputs: WorkInputs<PostInput>;
  rows: readonly InputRow<PostInput>[];
  own: OwnMember;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it and fills in what, the brief and working files. */
export function TeamStep(props: TeamStepProps) {
  const { people, post, files, onFiles, inputs, rows, own, disabled } = props;
  const { t } = useTranslation();
  // Changing the team is for publishers and the author; others edit the rest.
  const lockedTeam = post ? !post.can.manage : false;
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="team" copy="content.steps.team" />
      <FormCard id="post-people" title={t("workTeam.members")}>
        <TeamMembersField
          people={people}
          saved={post?.teammates}
          inputs={inputs}
          limit={CONTENT_TEAMMATE_LIMIT}
          pending={disabled}
          locked={lockedTeam}
          own={{
            userId: own.userId,
            fields: (
              <OwnMemberFields
                own={own}
                inputs={inputs}
                isLocked={Boolean(post?.inputLock)}
                disabled={disabled}
              />
            ),
          }}
        />
      </FormCard>
      <InputsProgress id="team-inputs" rows={rows} />
      <FormCard>
        <BriefFields notesMaxLength={CONTENT_NOTES_MAX_LENGTH} disabled={disabled} />
      </FormCard>
      <FormCard>
        <MediaFields
          images={{
            title: t("content.form.images"),
            aside: <InputOwners rows={rows} input="team_image" />,
            uploadLabel: t("projects.files.addImages"),
            existing: post?.teamImages ?? [],
            changes: files.team_image,
            onChange: onFiles("team_image"),
          }}
          files={{
            title: t("content.form.files"),
            aside: <InputOwners rows={rows} input="team" />,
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
