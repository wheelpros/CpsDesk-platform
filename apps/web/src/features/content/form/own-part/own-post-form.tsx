import {
  canSetContentStatus,
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_WORK_STATUSES,
  type ContentTeammate,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { LinkField } from "@/features/work-form/fields/link-field";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { OwnPartForm } from "@/features/work-form/own-part/own-part-form";
import type { OwnPartValues } from "@/features/work-form/own-part/own-part-schema";
import { partNotice } from "@/features/work-form/own-part/notice/part-notice";
import { buttonVariants } from "@/shared/ui/button";
import { LoadFailure } from "@/shared/ui/load-failure";
import { OwnPostFiles } from "./own-post-files";
import { useOwnPost } from "./use-own-post";

/** Edit post for someone on its team: what they were given to fill in, and nothing else of the post. */
export function OwnPostForm({ post }: { post: StaffPost }) {
  const me = useSignedInUser();
  const part = post.teammates.find((person) => person.id === me.id);
  return part ? <OwnPart post={post} part={part} /> : <LoadFailure status={403} />;
}

function OwnPart({ post, part }: { post: StaffPost; part: ContentTeammate }) {
  const { t } = useTranslation();
  const { files, onFiles, isGiven, missing, ...work } = useOwnPost(post, part);
  const nameOf = (input: PostInput) => t(`workInputs.post.${input}`);
  return (
    <OwnPartForm
      work={work}
      part={part}
      statuses={CONTENT_WORK_STATUSES.filter((next) => canSetContentStatus(part, next))}
      missing={missing.map(nameOf)}
      assignmentNote={part.assignmentNote}
      notice={partNotice({
        kind: "post",
        inputs: part.inputs,
        lock: post.inputLock,
        isReopened: post.approval === "changes_requested",
      })}
      cancel={
        <Link
          to="/content/$id"
          params={{ id: post.id }}
          className={buttonVariants({ variant: "ghost" })}
        >
          {t("shared.cancel")}
        </Link>
      }
    >
      {isGiven("caption") && (
        <RichTextField<OwnPartValues>
          name="text"
          label={nameOf("caption")}
          maxText={CONTENT_CAPTION_TEXT_MAX_LENGTH}
        />
      )}
      {isGiven("link") && <LinkField maxLength={CONTENT_LINK_MAX_LENGTH} />}
      <OwnPostFiles
        post={post}
        given={part.inputs.filter(isGiven)}
        files={files}
        onFiles={onFiles}
        disabled={work.pending}
      />
    </OwnPartForm>
  );
}
