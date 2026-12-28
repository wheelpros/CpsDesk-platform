import type { ContentOptions, StaffPost } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { PublishReadiness } from "@/features/work-form/inputs/publish-readiness";
import { PublishStep } from "@/features/work-form/publish-step";
import { FinishButtons, KeepButton } from "@/features/work-form/save-buttons";
import { workProblem } from "@/features/work-form/work-problem";
import { ApiRequestError } from "@/shared/lib/api";
import { buttonVariants } from "@/shared/ui/button";
import { SteppedForm } from "@/shared/ui/form-steps/stepped-form";
import { StageBadge } from "../content-labels";
import { contentTeamOptionsQuery } from "../content-queries";
import { DeletePostDialog } from "../details/delete-post-dialog";
import { mayAskApproval } from "./model/may-ask-approval";
import { clientIdOf } from "./model/post-form-schema";
import { POST_STEPS, type PostStep } from "./model/post-steps";
import { PostStep as PostStepView } from "./steps/post/post-step";
import { TeamStep } from "./steps/team/team-step";
import { useChangeClient } from "./use-change-client";
import { usePostForm } from "./use-post-form";
import { usePostInputs } from "./use-post-inputs";

interface PostFormProps {
  options: ContentOptions;
  post?: StaffPost;
  step: PostStep;
  onStep: (step: PostStep) => void;
}

/** Write or edit a post in three steps: what the client sees, the team's part, then publishing. */
export function PostForm({ options, post, step, onStep }: PostFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const { form, own, files, onFiles, ...work } = usePostForm({ options, post, step, onStep });
  const changeClient = useChangeClient({ form, options, post });
  const [clientId, title] = form.watch(["clientId", "title"]);
  const team = useQuery(contentTeamOptionsQuery(clientIdOf(clientId)));
  const { inputs, rows } = usePostInputs({ form, files, post, people: team.data?.people ?? [] });
  const canPublish = options.can.publish;
  const isLocked = work.error instanceof ApiRequestError && work.error.code === "client_locked";

  return (
    <FormProvider {...form}>
      <SteppedForm
        label={t("content.steps.label")}
        steps={POST_STEPS.map((id) => ({
          id,
          title: t(`content.steps.${id}.title`),
          caption: t(`content.steps.${id}.audience`),
        }))}
        step={step}
        failed={work.failed}
        onStep={work.goTo}
        onSubmit={work.keep}
        cancel={
          <Link
            {...(post ? { to: "/content/$id", params: { id: post.id } } : { to: "/content" })}
            className={buttonVariants({ variant: "ghost" })}
          >
            {t("shared.cancel")}
          </Link>
        }
        aside={
          <KeepButton
            isPublished={work.before !== "draft"}
            isAsking={work.isAsking}
            pending={work.pending}
          />
        }
        finish={
          <FinishButtons
            before={work.before}
            after={work.after}
            isAsking={work.isAsking}
            canPublish={canPublish}
            labels={{ publish: t("content.form.publish"), schedule: t("content.form.schedule") }}
            onSave={work.saveAs}
            pending={work.pending}
          />
        }
        problem={isLocked ? t("content.form.clientLockedError") : workProblem(work.error, t)}
        unsaved={work.unsaved.isUnsaved}
      >
        <div hidden={step !== "post"}>
          <PostStepView
            options={options}
            post={post}
            files={files}
            onFiles={onFiles}
            onClient={(id) => void changeClient(id)}
            rows={rows}
            disabled={work.pending}
          />
        </div>
        <div hidden={step !== "team"}>
          <TeamStep
            people={team.data?.people}
            post={post}
            files={files}
            onFiles={onFiles}
            inputs={inputs}
            rows={rows}
            own={own}
            disabled={work.pending}
          />
        </div>
        <div hidden={step !== "publish"}>
          <PublishStep
            copy="content.steps.publish"
            badge={<StageBadge stage={post?.stage ?? "draft"} />}
            publishedByOthers={canPublish ? undefined : t("content.form.publisherSchedules")}
            askClientId={mayAskApproval(options, post, clientId) ? clientId : null}
            approval={post?.approval ?? null}
            standing={work.before}
            readiness={
              <PublishReadiness rows={rows} canPublish={canPublish && work.before !== "live"} />
            }
            onDelete={
              post?.can.manage
                ? { label: t("content.delete.action"), open: () => setDeleting(true) }
                : undefined
            }
          />
        </div>
      </SteppedForm>
      {post && (
        <DeletePostDialog
          post={{ id: post.id, title: title || post.title }}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => {
            work.unsaved.release();
            void navigate({ to: "/content" });
          }}
        />
      )}
    </FormProvider>
  );
}
