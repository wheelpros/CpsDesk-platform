import {
  CONTENT_FILE_LIMIT,
  CONTENT_IMAGE_LIMIT,
  type ContentFileKind,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { UploadField } from "@/features/work-form/fields/upload-field";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { SHAPE_TILES } from "../../shape/shape-classes";
import { savedPostFiles } from "../model/post-files";

/** In the order the whole form shows them. */
const LISTS = {
  image: { accepts: "images", limit: CONTENT_IMAGE_LIMIT, upload: "addImages" },
  client: { accepts: "documents", limit: CONTENT_FILE_LIMIT, upload: "addClientFiles" },
  team_image: { accepts: "images", limit: CONTENT_FILE_LIMIT, upload: "addImages" },
  team: { accepts: "documents", limit: CONTENT_FILE_LIMIT, upload: "addTeamFiles" },
} as const;

interface OwnPostFilesProps {
  post: StaffPost;
  /** The inputs that are theirs to fill in now. */
  given: readonly PostInput[];
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** The post's pictures and files a teammate was given, one list under the other. */
export function OwnPostFiles({ post, given, files, onFiles, disabled }: OwnPostFilesProps) {
  const { t } = useTranslation();
  const saved = savedPostFiles(post);
  const kinds = (Object.keys(LISTS) as ContentFileKind[]).filter((kind) => given.includes(kind));
  return kinds.map((kind) => (
    <UploadField
      key={kind}
      title={t(`workInputs.post.${kind}`)}
      uploadLabel={t(`projects.files.${LISTS[kind].upload}`)}
      accepts={LISTS[kind].accepts}
      limit={LISTS[kind].limit}
      className={kind === "image" ? SHAPE_TILES[post.shape] : undefined}
      existing={saved[kind]}
      changes={files[kind]}
      onChange={onFiles(kind)}
      disabled={disabled}
    />
  ));
}
