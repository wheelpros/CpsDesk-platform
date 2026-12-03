import { zodResolver } from "@hookform/resolvers/zod";
import { type ContentFileKind, type ContentOptions, type StaffPost } from "@cpsdesk/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { contentTeamOptionsQuery } from "../content-queries";
import {
  emptyPost,
  postFormFor,
  postValuesOf,
  type PostFormValues,
  type SaveIntent,
} from "./model/post-form-schema";
import { fieldsOf, stepsPassed, stepsWithErrors, type PostStep } from "./model/post-steps";
import { FormAlert } from "./parts/form-alert";
import { PostFormActions } from "./post-form-actions";
import { PostStep as PostStepView } from "./steps/post/post-step";
import { PublishStep } from "./steps/publish/publish-step";
import { StepBar } from "./steps/step-bar";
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
  const team = useQuery(contentTeamOptionsQuery(clientId || null));
  const canPublish = options.can.publish;
  const failed = stepsWithErrors(form.formState.errors);
  const save = useSavePost({ post, files });
  const disabled = save.isPending;
  const setFilesOf = (kind: ContentFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  /** A new client brings a new team: people who aren't on it come off the post. */
  const changeClient = async (next: string) => {
    form.setValue("clientId", next, { shouldDirty: true });
    if (!next) form.setValue("askApproval", false);
    const pool = await queryClient.ensureQueryData(contentTeamOptionsQuery(next || null));
    const kept = form
      .getValues("teammates")
      .filter((person) => pool.people.some((option) => option.id === person.userId));
    form.setValue("teammates", kept, { shouldDirty: true });
  };

  /** Moving on checks each step left behind and stops on the first one with a field to fix. */
  const goTo = async (target: PostStep) => {
    for (const passed of stepsPassed(step, target)) {
      const valid = await form.trigger([...fieldsOf(passed)], { shouldFocus: true });
      if (!valid) return onStep(passed);
    }
    onStep(target);
  };

  const saveAs = (intent: SaveIntent) =>
    form.handleSubmit(
      (values) => save.mutate({ values, intent }),
      (errors) => {
        const [first] = stepsWithErrors(errors);
        if (first) onStep(first);
      },
    );
  /** Enter in a field keeps the post as it stands: it never publishes a draft. */
  const keeps: SaveIntent = post?.published ? "publish" : "draft";

  return (
    <form noValidate onSubmit={saveAs(keeps)} className="grid gap-5 pb-24 tablet:pb-0">
      <StepBar current={step} failed={failed} onStep={(target) => void goTo(target)} />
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
        <PublishStep form={form} canPublish={canPublish} post={post} />
      </div>

      {save.isError && (
        <FormAlert>
          {save.error instanceof ApiRequestError && save.error.status === 409
            ? t("content.form.stale")
            : errorMessage(save.error, t, { 403: "errors.noAccess" })}
        </FormAlert>
      )}

      <PostFormActions
        step={step}
        onStep={(target) => void goTo(target)}
        postId={post?.id}
        canPublish={canPublish}
        published={post?.published ?? false}
        scheduled={Boolean(form.watch("date"))}
        onSave={(intent) => void saveAs(intent)()}
        disabled={disabled}
      />
    </form>
  );
}
