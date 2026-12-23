import {
  CONTENT_TEAMMATE_LIMIT,
  type ContentTeamOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { TeamField } from "@/shared/team/team-field";
import { Card } from "@/shared/ui/card";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { TeamMedia } from "./team-media";

interface TeamStepProps {
  form: UseFormReturn<PostFormValues>;
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  teamImages: FileChanges;
  onTeamImages: (changes: FileChanges) => void;
  teamFiles: FileChanges;
  onTeamFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it, how far they are, and the working files. */
export function TeamStep(props: TeamStepProps) {
  const { t } = useTranslation();
  const { form, people, post, disabled } = props;
  // Changing the team is for publishers and the author; others edit the rest.
  const lockedTeam = post ? !post.can.manage : false;
  return (
    <div className="grid gap-4.5">
      <StepHeading step="team" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <span className="text-[13px] font-bold">{t("content.form.people")}</span>
        <Controller
          control={form.control}
          name="teammates"
          render={({ field }) => (
            <TeamField
              people={people}
              saved={post?.teammates}
              value={field.value}
              onChange={field.onChange}
              limit={CONTENT_TEAMMATE_LIMIT}
              disabled={disabled || lockedTeam}
            />
          )}
        />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <TeamMedia
          post={post}
          images={props.teamImages}
          onImages={props.onTeamImages}
          files={props.teamFiles}
          onFiles={props.onTeamFiles}
          disabled={disabled}
        />
      </Card>
    </div>
  );
}
