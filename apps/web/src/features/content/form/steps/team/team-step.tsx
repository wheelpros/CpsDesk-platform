import type { ContentTeamOptions, StaffPost } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { Card } from "@/shared/ui/card";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { PeoplePicker } from "./people-picker";
import { TeamMedia } from "./team-media";
import { WorkBriefFields } from "./work-brief-fields";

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

/** Step two, the agency's own: who works on it, how pressing it is, the brief and working files. */
export function TeamStep(props: TeamStepProps) {
  const { form, people, post, disabled } = props;
  // Changing the team is for publishers and the author; others edit the rest.
  const lockedTeam = post ? !post.can.manage : false;
  return (
    <div className="grid gap-4.5">
      <StepHeading step="team" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <Controller
          control={form.control}
          name="teammates"
          render={({ field }) => (
            <PeoplePicker
              people={people}
              post={post}
              value={field.value}
              onChange={field.onChange}
              disabled={disabled || lockedTeam}
            />
          )}
        />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <WorkBriefFields form={form} disabled={disabled} />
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
