import { zodResolver } from "@hookform/resolvers/zod";
import {
  CONTENT_FILE_KINDS,
  type ContentFileKind,
  type ContentOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useSignedInUser } from "@/features/auth/use-session";
import { fileJobs, type FileJob } from "@/features/work-form/model/save-work";
import { ownChangeOf, type OwnMember } from "@/features/work-form/own-part/editor/own-member";
import { useWorkForm, type WorkRequest } from "@/features/work-form/use-work-form";
import { useAgencyToday } from "@/shared/agency/agency-context";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { contentApi } from "../content-api";
import { savedPostFiles } from "./model/post-files";
import { CONTENT } from "../content-queries";
import {
  clientIdOf,
  emptyPost,
  postBodyOf,
  postFormFor,
  postValuesOf,
  scheduleOf,
  type PostFormValues,
} from "./model/post-form-schema";
import { POST_STEP_FIELDS, POST_STEPS, type PostStep } from "./model/post-steps";

interface PostFormOptions {
  options: ContentOptions;
  post?: StaffPost;
  step: PostStep;
  onStep: (step: PostStep) => void;
}

/** The post's values and rules, on the form posts share with phases. */
export function usePostForm({ options, post, step, onStep }: PostFormOptions) {
  const navigate = useNavigate();
  const today = useAgencyToday();
  const own = { userId: useSignedInUser().id, saved: post?.teammates };
  const schedule = post && scheduleOf(post);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(
      postFormFor({ canPublish: options.can.publish, today, saved: schedule, own }),
    ),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: post ? postValuesOf(post, own) : emptyPost(own),
  });
  const work = useWorkForm({
    form,
    steps: POST_STEPS,
    fieldsOf: POST_STEP_FIELDS,
    step,
    onStep,
    saved: post &&
      schedule && { id: post.id, version: post.version, isPublished: post.published, schedule },
    fileKinds: CONTENT_FILE_KINDS,
    requestOf: (values, files) => requestOf(values, files, own, post),
    queryKey: CONTENT,
    open: (id) => navigate({ to: "/content/$id", params: { id } }),
  });
  return { form, own, ...work };
}

function requestOf(
  values: PostFormValues,
  files: Record<ContentFileKind, FileChanges>,
  own: OwnMember,
  post?: StaffPost,
): WorkRequest {
  const ownPart = ownChangeOf(values, own);
  return {
    api: {
      create: (schedule, idempotencyKey) =>
        contentApi.create({ ...postBodyOf(values, schedule, own), idempotencyKey }),
      update: (id, schedule, base) =>
        contentApi.update(id, { ...postBodyOf(values, schedule, own), ...base }),
    },
    files: postFileJobs(files, post),
    ask: clientIdOf(values.clientId) ? contentApi.askApproval : null,
    own: ownPart && ((id) => contentApi.saveMyPart(id, ownPart)),
  };
}

function postFileJobs(files: Record<ContentFileKind, FileChanges>, post?: StaffPost): FileJob[] {
  const saved = savedPostFiles(post);
  return CONTENT_FILE_KINDS.flatMap((kind) =>
    fileJobs(files[kind], {
      clientSees: kind === "image" || kind === "client",
      saved: saved[kind],
      add: (id, file) => contentApi.addFile(id, kind, file),
      remove: contentApi.removeFile,
    }),
  );
}
