import {
  missingInputs,
  postInputState,
  type ContentFileKind,
  type PostInput,
} from "@cpsdesk/contracts";
import { contentPosts, sql } from "@cpsdesk/db";
import { postInputLock } from "../../content-rules";

/** Read beside a post, to tell whether its inputs are open and which hold something. */
export const postInputFacts = {
  approval: contentPosts.approval,
  status: contentPosts.status,
  hasCaption: sql<boolean>`"content_posts"."caption" <> ''`,
  hasLink: sql<boolean>`"content_posts"."link" is not null`,
  fileKinds: sql<ContentFileKind[]>`array(select distinct cf.purpose from content_files cf
    where cf.post_id = "content_posts"."id")`,
};

type PostInputFacts = Parameters<typeof postInputLock>[0] & Parameters<typeof postInputState>[0];

/** What someone still has to add to a post; nothing while their inputs are locked. */
export const missingPostInputs = (
  given: readonly PostInput[],
  facts: PostInputFacts,
): PostInput[] => (postInputLock(facts) ? [] : missingInputs(given, postInputState(facts)));
