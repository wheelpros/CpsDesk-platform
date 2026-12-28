import {
  POST_INPUTS,
  type ContentFileKind,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { inputRows } from "@/features/work-form/inputs/input-rows";
import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { PostFormValues } from "./model/post-form-schema";
import { postInputsNow } from "./model/post-input-state";

interface PostInputsOptions {
  form: UseFormReturn<PostFormValues>;
  files: Record<ContentFileKind, FileChanges>;
  post?: StaffPost;
  people: readonly { id: string; name: string }[];
}

/** What people can be asked to fill in on this post, and who was asked for what. */
export function usePostInputs({ form, files, post, people }: PostInputsOptions) {
  const { t } = useTranslation();
  const [caption, link, teammates] = form.watch(["caption", "link", "teammates"]);
  const inputs: WorkInputs<PostInput> = {
    all: POST_INPUTS,
    labelOf: (input) => t(`workInputs.post.${input}`),
    state: postInputsNow({ caption, link, files }, post),
  };
  const known = [...(post?.teammates ?? []), ...people];
  return { inputs, rows: inputRows(inputs, teammates, known) };
}
