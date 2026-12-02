import type { ContentOptions, StaffPost } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { Card } from "@/shared/ui/card";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { PostDetailsFields } from "./post-details-fields";
import { PostMedia } from "./post-media";
import { PostWordsFields } from "./post-words-fields";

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

/** Step one, everything the client will see: who it is for, what it is, its words and pictures. */
export function PostStep(props: PostStepProps) {
  const { form, disabled } = props;
  return (
    <div className="grid gap-4.5">
      <StepHeading step="post" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <PostDetailsFields
          form={form}
          options={props.options}
          onClient={props.onClient}
          disabled={disabled}
        />
        <PostWordsFields form={form} />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <PostMedia
          post={props.post}
          images={props.images}
          onImages={props.onImages}
          clientFiles={props.clientFiles}
          onClientFiles={props.onClientFiles}
          disabled={disabled}
        />
      </Card>
    </div>
  );
}
