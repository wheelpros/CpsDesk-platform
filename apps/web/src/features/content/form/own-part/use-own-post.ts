import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_FILE_KINDS,
  CONTENT_LINK_MAX_LENGTH,
  type ContentFileKind,
  type ContentTeammate,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import type { FileList } from "@/features/work-form/own-part/send-files";
import { useOwnPart } from "@/features/work-form/own-part/use-own-part";
import { contentApi } from "../../content-api";
import { CONTENT } from "../../content-queries";
import { savedPostFiles } from "../model/post-files";
import { postInputsNow } from "../model/post-input-state";

/** A teammate's part of a post, on the form posts share with phases. */
export function useOwnPost(post: StaffPost, part: ContentTeammate) {
  const navigate = useNavigate();
  return useOwnPart<PostInput, ContentFileKind>({
    part,
    lock: post.inputLock,
    texts: { text: post.caption, link: post.link },
    textInput: "caption",
    limits: { textMax: CONTENT_CAPTION_TEXT_MAX_LENGTH, linkMax: CONTENT_LINK_MAX_LENGTH },
    files: fileLists(post),
    stateOf: ({ text, link }, files) => postInputsNow({ caption: text, link, files }, post),
    save: ({ text, ...rest }) => contentApi.saveMyPart(post.id, { ...rest, caption: text }),
    queryKey: CONTENT,
    open: () => navigate({ to: "/content/$id", params: { id: post.id } }),
  });
}

function fileLists(post: StaffPost) {
  const saved = savedPostFiles(post);
  const listOf = (kind: ContentFileKind): FileList => ({
    saved: saved[kind],
    add: (file) => contentApi.addFile(post.id, kind, file),
    remove: (fileId) => contentApi.removeFile(post.id, fileId),
  });
  return Object.fromEntries(CONTENT_FILE_KINDS.map((kind) => [kind, listOf(kind)])) as Record<
    ContentFileKind,
    FileList
  >;
}
