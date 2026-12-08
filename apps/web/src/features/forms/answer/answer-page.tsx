import type { MyForm } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { AskManagerButton } from "@/features/messages/ask-manager/ask-manager-button";
import { cn } from "@/shared/lib/cn";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { BRAND_TINT, tintStyle } from "../common/form-tint";
import { myFormQuery } from "../forms-queries";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { QuestionScreen } from "./screens/question-screen";
import { ReviewScreen } from "./screens/review-screen";
import { SectionScreen } from "./screens/section-screen";
import { SentScreen } from "./screens/sent-screen";
import { useAnswerFlow } from "./use-answer-flow";
import { useDraftSaver } from "./use-draft-saver";
import { useSubmit } from "./use-submit";
import { WelcomeScreen } from "./screens/welcome-screen";

/** A client answering a form, or reading what their company answered. */
export function AnswerFormPage() {
  const { id } = useParams({ from: "/app/forms/$id/answer" });
  const user = useSignedInUser();
  if (user.kind !== "client") return <LoadFailure status={403} />;
  return <AnswerLoader key={id} id={id} />;
}

function AnswerLoader({ id }: { id: string }) {
  const form = useQuery(myFormQuery(id));
  const [justSent, setJustSent] = useState(false);
  if (form.data?.status === "answered") {
    return (
      <AnswerFrame formId={id} title={form.data.title} answered>
        <SentScreen form={form.data} justSent={justSent} />
      </AnswerFrame>
    );
  }
  if (form.isError) return <LoadFailure error={form.error} />;
  if (!form.data) return <Skeleton className="h-96 rounded-card" />;
  return <Answering form={form.data} onSent={() => setJustSent(true)} />;
}

function Answering({ form, onSent }: { form: MyForm; onSent: () => void }) {
  const { t } = useTranslation();
  const flow = useAnswerFlow(form);
  const draft = useDraftSaver(form.id, flow.answers);
  const submit = useSubmit({
    form,
    answers: flow.answers,
    onFileRefused: flow.stopAt,
    onSent: () => {
      draft.close();
      onSent();
    },
  });
  const hasFiles = Object.values(flow.answers).some((answer) => answer instanceof File);
  const send = () => {
    if (!flow.demandMissing()) submit.mutate();
  };
  return (
    <AnswerFrame formId={form.id} title={form.title}>
      {flow.stage === "welcome" && <WelcomeScreen flow={flow} />}
      {flow.stage === "ask" &&
        (flow.sectioned ? (
          <SectionScreen flow={flow} saved={draft.state} />
        ) : (
          <QuestionScreen flow={flow} saved={draft.state} />
        ))}
      {flow.stage === "review" && (
        <ReviewScreen flow={flow} onSend={send} isSending={submit.isPending} />
      )}
      <LeaveDialog
        when={() => hasFiles && !submit.isSuccess}
        title={t("forms.leave.filesTitle")}
        body={t("forms.leave.filesBody")}
      />
    </AnswerFrame>
  );
}

interface AnswerFrameProps {
  formId: string;
  title: string;
  answered?: boolean;
  children: ReactNode;
}

function AnswerFrame({ formId, title, answered = false, children }: AnswerFrameProps) {
  const { t } = useTranslation();
  return (
    <section
      style={answered ? tintStyle("var(--success)") : BRAND_TINT}
      className={cn(
        "-mx-4 -my-5 grid min-h-[calc(100dvh-3.75rem)] min-w-0 grid-rows-[auto_1fr] gap-3 px-4 pt-2 tablet:mx-0 tablet:my-0 tablet:min-h-170 tablet:gap-5 tablet:rounded-[1.875rem] tablet:px-7.5 tablet:pt-4.5 tablet:pb-8.5",
        answered ? "bg-success-soft" : "bg-brand-soft",
      )}
    >
      <header className="-ms-2.5 flex min-w-0 items-center gap-1 tablet:ms-0 tablet:gap-2">
        <Link
          to="/forms"
          aria-label={t(answered ? "forms.answer.backToForms" : "forms.answer.saveAndClose")}
          title={t(answered ? "forms.answer.backToForms" : "forms.answer.saveAndClose")}
          className="grid size-11 shrink-0 place-items-center rounded-control text-ink hover:bg-surface"
        >
          <X className="size-5" aria-hidden />
        </Link>
        <h1 className="truncate text-[15px] font-bold" title={title}>
          <bdi>{title}</bdi>
        </h1>
        <AskManagerButton
          link={{ type: "form", id: formId, projectId: null, title }}
          compact
          className="ms-auto shrink-0"
        />
      </header>
      {children}
    </section>
  );
}
