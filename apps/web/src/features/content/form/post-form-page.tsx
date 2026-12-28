import type { Post, StaffPost } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { hasOnlyOwnPart } from "@/features/work-form/own-part/may-open-form";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { contentOptionsQuery, postQuery } from "../content-queries";
import { OwnPostForm } from "./own-part/own-post-form";
import { PostForm } from "./post-form";
import type { PostStep } from "./model/post-steps";

export function NewPostPage() {
  const { t } = useTranslation();
  const { step = "post" } = useSearch({ from: "/app/content/new" });
  const navigate = useNavigate();
  const steps = useFreshSteps<PostStep>(
    "post",
    step,
    (next) => void navigate({ to: "/content/new", search: { step: next }, replace: true }),
  );
  return (
    <section>
      <PageHeader
        title={t("content.form.newTitle")}
        description={t("content.form.newSubtitle")}
        back={{ to: "/content", label: t("content.backToContent") }}
      />
      <FormLoader {...steps} />
    </section>
  );
}

export function EditPostPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/content/$id/edit" });
  const post = useQuery({ ...postQuery(id), ...TO_EDIT });
  const loaded = post.data?.view === "staff" ? post.data : null;
  const title = loaded && hasOnlyOwnPart(loaded.can) && loaded.title;
  return (
    <section>
      <PageHeader
        title={t("content.form.editTitle")}
        description={title ? <bdi>{title}</bdi> : t("content.form.editSubtitle")}
        back={{ to: "/content/$id", params: { id }, label: t("content.form.backToPost") }}
      />
      {post.isError ? (
        <LoadFailure error={post.error} />
      ) : post.isFetchedAfterMount ? (
        <EditPost post={post.data} />
      ) : (
        <FormSkeleton />
      )}
    </section>
  );
}

/** The whole form for an editor, their own part of it for a teammate. */
function EditPost({ post }: { post: Post | undefined }) {
  const { step = "post" } = useSearch({ from: "/app/content/$id/edit" });
  const navigate = useNavigate();
  if (post?.view !== "staff") return <LoadFailure status={403} />;
  if (hasOnlyOwnPart(post.can)) return <OwnPostForm post={post} />;
  if (!post.can.edit) return <LoadFailure status={403} />;
  const onStep = (next: PostStep) =>
    void navigate({
      to: "/content/$id/edit",
      params: { id: post.id },
      search: { step: next },
      replace: true,
    });
  return <FormLoader post={post} step={step} onStep={onStep} />;
}

interface FormLoaderProps {
  post?: StaffPost;
  step: PostStep;
  onStep: (step: PostStep) => void;
}

/** The form only once its options are in; a refusal shows instead. */
function FormLoader({ post, step, onStep }: FormLoaderProps) {
  const options = useQuery(contentOptionsQuery);
  if (options.isError) return <LoadFailure error={options.error} />;
  if (!options.data) return <FormSkeleton />;
  if (!post && !options.data.can.create) return <LoadFailure status={403} />;
  return <PostForm options={options.data} post={post} step={step} onStep={onStep} />;
}

const FormSkeleton = () => <Skeleton className="h-96 rounded-panel" />;
