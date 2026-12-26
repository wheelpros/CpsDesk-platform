import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { contentOptionsQuery, postQuery } from "../content-queries";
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
  const { step = "post" } = useSearch({ from: "/app/content/$id/edit" });
  const navigate = useNavigate();
  const onStep = (next: PostStep) =>
    void navigate({
      to: "/content/$id/edit",
      params: { id },
      search: { step: next },
      replace: true,
    });
  return (
    <section>
      <PageHeader
        title={t("content.form.editTitle")}
        description={t("content.form.editSubtitle")}
        back={{ to: "/content/$id", params: { id }, label: t("content.form.backToPost") }}
      />
      <FormLoader postId={id} step={step} onStep={onStep} />
    </section>
  );
}

interface FormLoaderProps {
  postId?: string;
  step: PostStep;
  onStep: (step: PostStep) => void;
}

/** The form only once its options and post are in; a refusal shows instead. */
function FormLoader({ postId, step, onStep }: FormLoaderProps) {
  const options = useQuery(contentOptionsQuery);
  const post = useQuery({ ...postQuery(postId ?? ""), ...TO_EDIT, enabled: Boolean(postId) });
  const failed = options.error ?? (postId ? post.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!options.data || (postId && !post.isFetchedAfterMount)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  const existing = post.data?.view === "staff" ? post.data : undefined;
  const allowed = postId ? existing?.can.edit : options.data.can.create;
  if (!allowed) return <LoadFailure status={403} />;
  return <PostForm options={options.data} post={existing} step={step} onStep={onStep} />;
}
