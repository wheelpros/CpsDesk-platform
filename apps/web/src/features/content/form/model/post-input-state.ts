import {
  CONTENT_FILE_KINDS,
  postInputState,
  type ContentFileKind,
  type StaffPost,
} from "@cpsdesk/contracts";
import { richTextLength } from "@/features/work-form/model/rules";
import { holdsFiles, type FileChanges } from "@/shared/ui/files/files-field";
import { savedPostFiles } from "./post-files";

interface PostInputValues {
  caption: string;
  link: string | null;
  files: Record<ContentFileKind, FileChanges>;
}

/** Which of a post's inputs hold something, with what the form changed so far. */
export function postInputsNow({ caption, link, files }: PostInputValues, post?: StaffPost) {
  const saved = savedPostFiles(post);
  return postInputState({
    hasCaption: richTextLength(caption) > 0,
    hasLink: Boolean(link?.trim()),
    fileKinds: CONTENT_FILE_KINDS.filter((kind) => holdsFiles(saved[kind], files[kind])),
  });
}
