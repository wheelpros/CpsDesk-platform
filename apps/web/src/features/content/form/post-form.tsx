import { zodResolver } from "@hookform/resolvers/zod";
import { type ContentFileKind, type ContentOptions, type StaffPost } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { Button } from "@/shared/ui/button";
import { noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { toast } from "@/shared/ui/sonner";
import { CONTENT, contentTeamOptionsQuery } from "../content-queries";
import {
  emptyPost,
  postForm,
  postValuesOf,
  stageAfterSave,
  type PostFormValues,
} from "./post-form-schema";
import { PostStep as PostStepView } from "./post-step";
import { nextStep, previousStep, stepsWithErrors, type PostStep } from "./post-steps";
import { PublishStep } from "./publish-step";
import { savePost, type PostSaved } from "./save-post";
import { StepBar } from "./step-bar";
import { TeamStep } from "./team-step";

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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [files, setFiles] = useState<Record<ContentFileKind, FileChanges>>({
    image: noFileChanges(),
    client: noFileChanges(),
    team: noFileChanges(),
  });
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: post ? postValuesOf(post) : emptyPost(),
  });
  const clientId = form.watch("clientId");
  const team = useQuery(contentTeamOptionsQuery(clientId || null));
  const canPublish = options.can.publish;
  const stage = stageAfterSave(form.watch(), canPublish);
  const failed = stepsWithErrors(form.formState.errors);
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

  const save = useMutation({
    mutationFn: (values: PostFormValues) =>
      savePost({ post, idempotencyKey, values, canPublish, files }),
    onSuccess: async (saved, values) => {
      announce(saved, values.title);
      await queryClient.invalidateQueries({ queryKey: CONTENT });
      await navigate({ to: "/content", search: { open: saved.id } });
    },
  });

  function announce(saved: PostSaved, title: string) {
    if (saved.failedFiles.length) {
      toast.error(
        t("content.form.filesFailed", {
          names: formatList(saved.failedFiles.map(isolate), i18n.language),
        }),
      );
    }
    if (saved.askedApproval === false) toast.error(t("content.form.approvalFailed"));
    if (!saved.failedFiles.length && saved.askedApproval !== false) {
      const key = saved.askedApproval ? "content.form.savedAndAsked" : "content.form.saved";
      toast.success(t(key, { name: isolate(title) }));
    }
  }

  const submit = form.handleSubmit(
    (values) => save.mutate(values),
    (errors) => {
      const [first] = stepsWithErrors(errors);
      if (first) onStep(first);
    },
  );
  const previous = previousStep(step);
  const next = nextStep(step);
  const saveLabel = t(post ? "content.form.saveChanges" : `content.form.save.${stage}`);
  const disabled = save.isPending;

  return (
    <form noValidate onSubmit={submit} className="grid gap-5 pb-24 tablet:pb-0">
      <StepBar current={step} failed={failed} onStep={onStep} />
      {failed.length > 0 && (
        <p
          role="alert"
          className="rounded-control bg-danger-soft px-4 py-3 text-[13px] text-danger"
        >
          {t("content.form.fixSteps", {
            steps: formatList(
              failed.map((s) => t(`content.steps.${s}.title`)),
              i18n.language,
            ),
          })}
        </p>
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
          teamFiles={files.team}
          onTeamFiles={setFilesOf("team")}
          disabled={disabled}
        />
      </div>
      <div hidden={step !== "publish"}>
        <PublishStep form={form} canPublish={canPublish} stage={stage} post={post} />
      </div>

      {save.isError && (
        <p
          role="alert"
          className="rounded-control bg-danger-soft px-4 py-3 text-[13px] text-danger"
        >
          {save.error instanceof ApiRequestError && save.error.status === 409
            ? t("content.form.stale")
            : errorMessage(save.error, t, { 403: "errors.noAccess" })}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-line bg-canvas py-3 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-20 max-tablet:px-4">
        {previous ? (
          <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
            <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
            {t("content.form.back")}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={() => void navigate({ to: "/content", search: { open: post?.id } })}
          >
            {t("shared.cancel")}
          </Button>
        )}
        <div className="ms-auto flex items-center gap-2">
          {next ? (
            <>
              <Button type="submit" variant="secondary" disabled={disabled}>
                {saveLabel}
              </Button>
              <Button type="button" onClick={() => onStep(next)}>
                {t("content.form.next")}
                <ArrowRight aria-hidden className="rtl:-scale-x-100" />
              </Button>
            </>
          ) : (
            <Button type="submit" disabled={disabled}>
              {saveLabel}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
