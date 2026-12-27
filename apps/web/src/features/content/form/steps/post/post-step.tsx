import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_LINK_MAX_LENGTH,
  type ContentFileKind,
  type ContentOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { LinkField } from "@/features/work-form/fields/link-field";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { PostFormValues } from "../../model/post-form-schema";
import { PostDetailsFields } from "./post-details-fields";
import { PostMediaFields } from "./post-media-fields";
import { ShapeField } from "./shape-field";

interface PostStepProps {
  options: ContentOptions;
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  onClient: (clientId: string) => void;
  disabled: boolean;
}

/** Step one: who it is for, its shape and words, then its pictures and files as the client will see them. */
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
        <ShapeField />
        <RichTextField<PostFormValues>
          name="caption"
          label={t("content.form.caption")}
          maxText={CONTENT_CAPTION_TEXT_MAX_LENGTH}
        />
        <LinkField maxLength={CONTENT_LINK_MAX_LENGTH} />
      </FormCard>
      <FormCard>
        <PostMediaFields post={post} files={files} onFiles={onFiles} disabled={disabled} />
      </FormCard>
    </div>
  );
}
