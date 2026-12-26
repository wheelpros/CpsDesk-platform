import {
  CONTENT_FILE_LIMIT,
  type ContentFileKind,
  type ContentOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { PostComposition } from "./post-composition";
import { PostDetailsFields } from "./post-details-fields";

interface PostStepProps {
  options: ContentOptions;
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  onClient: (clientId: string) => void;
  disabled: boolean;
}

/** Step one: who it is for, and its pictures, words and files as the client will see them. */
export function PostStep(props: PostStepProps) {
  const { options, post, files, onFiles, onClient, disabled } = props;
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="client" copy="content.steps.post" />
      <FormCard>
        <PostDetailsFields
          options={options}
          clientLocked={post?.clientLocked ?? false}
          onClient={onClient}
          disabled={disabled}
        />
      </FormCard>
      <FormCard>
        <PostComposition
          saved={post?.images ?? []}
          images={files.image}
          onImages={onFiles("image")}
          disabled={disabled}
        />
      </FormCard>
      <FormCard>
        <FilesBlock title={t("content.form.clientFiles")} hint={t("content.form.clientFilesHint")}>
          <FilesField
            uploadLabel={t("projects.files.addClientFiles")}
            hint={t("projects.files.documentHint")}
            accepts="documents"
            limit={CONTENT_FILE_LIMIT}
            existing={post?.clientFiles ?? []}
            changes={files.client}
            onChange={onFiles("client")}
            disabled={disabled}
          />
        </FilesBlock>
      </FormCard>
    </div>
  );
}
