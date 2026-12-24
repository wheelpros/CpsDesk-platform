import { CONTENT_FILE_LIMIT, type ContentOptions, type StaffPost } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { AudienceTag } from "@/shared/ui/form-steps/audience-tag";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { PostComposition } from "./post-composition";
import { PostDetailsFields } from "./post-details-fields";
import { WorkBriefFields } from "./work-brief-fields";

interface PostStepProps {
  form: UseFormReturn<PostFormValues>;
  options: ContentOptions;
  post?: StaffPost;
  images: FileChanges;
  onImages: (changes: FileChanges) => void;
  clientFiles: FileChanges;
  onClientFiles: (changes: FileChanges) => void;
  onClient: (clientId: string) => void;
  disabled: boolean;
}

/** Step one: who it is for, its pictures and words as the client will see them, and the team's brief. */
export function PostStep(props: PostStepProps) {
  const { t } = useTranslation();
  const { form, disabled } = props;
  return (
    <div className="grid gap-4.5">
      <StepHeading step="post" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <PostDetailsFields
          form={form}
          options={props.options}
          clientLocked={props.post?.clientLocked ?? false}
          onClient={props.onClient}
          disabled={disabled}
        />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <PostComposition
          form={form}
          saved={props.post?.images ?? []}
          images={props.images}
          onImages={props.onImages}
          disabled={disabled}
        />
      </Card>
      <Card aria-labelledby="brief-title" className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 id="brief-title" className="text-[15px] font-bold">
            {t("content.details.brief")}
          </h3>
          <AudienceTag kind="team" label={t("content.steps.team.audience")} />
        </div>
        <WorkBriefFields form={form} disabled={disabled} />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <FilesBlock title={t("content.form.clientFiles")} hint={t("content.form.clientFilesHint")}>
          <FilesField
            uploadLabel={t("projects.files.addClientFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            limit={CONTENT_FILE_LIMIT}
            existing={props.post?.clientFiles ?? []}
            changes={props.clientFiles}
            onChange={props.onClientFiles}
            disabled={disabled}
          />
        </FilesBlock>
      </Card>
    </div>
  );
}
