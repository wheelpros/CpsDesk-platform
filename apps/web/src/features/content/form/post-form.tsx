import { zodResolver } from "@hookform/resolvers/zod";
import { type ContentFileKind, type ContentOptions, type StaffPost } from "@cpsdesk/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { hasFileChanges, noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { FormAlert } from "@/shared/ui/form-alert";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import { contentTeamOptionsQuery } from "../content-queries";
import { mayAskApproval } from "./model/may-ask-approval";
import {
  clientIdOf,
  emptyPost,
  postFormFor,
  postValuesOf,
  type PostFormValues,
  type SaveIntent,
} from "./model/post-form-schema";
import { POST_STEP_FIELDS, POST_STEPS, type PostStep } from "./model/post-steps";
import { PostFormActions } from "./post-form-actions";
import { PostStep as PostStepView } from "./steps/post/post-step";
import { PublishStep } from "./steps/publish/publish-step";
import { TeamStep } from "./steps/team/team-step";
import { useSavePost } from "./use-save-post";

interface PostFormProps {
  options: ContentOptions;
  post?: StaffPost;
  step: PostStep;
  onStep: (step: PostStep) => void;
}

/**
 * Write or edit a post in three steps on one form: what the client sees, the
 * team's part, then publishing. Every step can be saved from; a failed field
 * marks its step and opens it.
 */
export function PostForm({ options, post, step, onStep }: PostFormProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<Record<ContentFileKind, FileChanges>>({
    image: noFileChanges(),
    client: noFileChanges(),
    team: noFileChanges(),
    team_image: noFileChanges(),
  });
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormFor(options.can.publish)),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: post ? postValuesOf(post) : emptyPost(),
  });
  const clientId = form.watch("clientId");
  const team = useQuery(contentTeamOptionsQuery(clientIdOf(clientId)));
  const canPublish = options.can.publish;
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: POST_STEPS,
    fieldsOf: POST_STEP_FIELDS,
    step,
    onStep,
  });
  const unsaved = useUnsavedWork(form.formState.isDirty || hasFileChanges(files));
  const save = useSavePost({ post, files, onSaved: unsaved.release });
  const disabled = save.isPending;
  const setFilesOf = (kind: ContentFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  /** A new client brings a new team: people who aren't on it come off the post. */
  const changeClient = async (next: string) => {
    form.setValue("clientId", next, { shouldDirty: true });
    if (!mayAskApproval(options, post, next)) form.setValue("ask.wanted", false);
    form.setValue("ask.approver", null);
    const pool = await queryClient.ensureQueryData(contentTeamOptionsQuery(clientIdOf(next)));
    const kept = form
      .getValues("teammates")
      .filter((person) => pool.people.some((option) => option.id === person.userId));
    form.setValue("teammates", kept, { shouldDirty: true });
  };

  const saveAs = (intent: SaveIntent) =>
    form.handleSubmit((values) => save.mutate({ values, intent }), openFirstFailed);
  /** Enter in a field keeps the post as it stands: it never publishes a draft. */
  const keeps: SaveIntent = post?.published ? "publish" : "draft";

  return (
    <form noValidate onSubmit={saveAs(keeps)} className="grid gap-5 pb-24 tablet:pb-0">
      <StepBar
        label={t("content.steps.label")}
        steps={POST_STEPS.map((id) => ({
          id,
          title: t(`content.steps.${id}.title`),
          caption: t(`content.steps.${id}.audience`),
        }))}
        current={step}
        failed={failed}
        needsFixLabel={t("content.steps.needsFix")}
        onStep={goTo}
      />
      {failed.length > 0 && (
        <FormAlert>
          {t("content.form.fixSteps", {
            steps: formatList(
              failed.map((s) => t(`content.steps.${s}.title`)),
              i18n.language,
            ),
          })}
        </FormAlert>
      )}

      <div hidden={step !== "post"}>
        <PostStepView
          form={form}
          options={options}
          post={post}
          images={files.image}
          onImages={setFilesOf("image")}
          clientFiles={files.client}
          onClientFiles={setFilesOf("client")}
          onClient={(id) => void changeClient(id)}
          disabled={disabled}
        />
      </div>
      <div hidden={step !== "team"}>
        <TeamStep
          form={form}
          people={team.data?.people}
          post={post}
          teamImages={files.team_image}
          onTeamImages={setFilesOf("team_image")}
          teamFiles={files.team}
          onTeamFiles={setFilesOf("team")}
          disabled={disabled}
        />
      </div>
      <div hidden={step !== "publish"}>
        <PublishStep form={form} options={options} post={post} />
      </div>

      {save.isError && (
        <FormAlert>
          {save.error instanceof ApiRequestError && save.error.code === "client_locked"
            ? t("content.form.clientLockedError")
            : errorMessage(save.error, t, {
                403: "errors.noAccess",
                409: "content.form.stale",
              })}
        </FormAlert>
      )}

      <PostFormActions
        step={step}
        onStep={goTo}
        postId={post?.id}
        canPublish={canPublish}
        published={post?.published ?? false}
        scheduled={Boolean(form.watch("date"))}
        onSave={(intent) => void saveAs(intent)()}
        disabled={disabled}
      />
      <LeaveDialog when={unsaved.isUnsaved} />
    </form>
  );
}
