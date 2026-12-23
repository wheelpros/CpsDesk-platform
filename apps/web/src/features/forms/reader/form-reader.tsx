import type { FormDetail } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { STATUS_PILL } from "../common/form-status";
import { clientTint } from "../common/form-tint";
import { formQuery, formResponseQuery } from "../forms-queries";
import { DeleteFormDialog } from "./delete-form-dialog";
import { EditReleasedDialog } from "./edit-released-dialog";
import { QuestionSheet } from "./question-sheet";
import { ReaderActions, type ReaderTask } from "./reader-actions";
import { ReturnDialog } from "./return-dialog";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { WithdrawDialog } from "./withdraw-dialog";

interface FormReaderProps {
  id: string;
  onClose: () => void;
}

/** A form as staff read it, with what they may do about it. */
export function FormReader({ id, onClose }: FormReaderProps) {
  const { t } = useTranslation();
  const form = useQuery(formQuery(id));
  const [task, setTask] = useState<ReaderTask | null>(null);
  const back = () => setTask(null);

  if (!form.data) {
    return (
      <SheetDialog title={t("forms.reader.title")} onClose={onClose}>
        {form.isError ? <LoadFailure error={form.error} /> : <Skeleton className="h-60" />}
      </SheetDialog>
    );
  }
  const dialog = { form: form.data, onClose: back, onDone: onClose };
  if (task === "return") return <ReturnDialog {...dialog} />;
  if (task === "withdraw") return <WithdrawDialog {...dialog} />;
  if (task === "delete") return <DeleteFormDialog {...dialog} />;
  if (task === "edit") return <EditReleasedDialog {...dialog} />;
  return <Reader form={form.data} onClose={onClose} onTask={setTask} />;
}

interface ReaderProps {
  form: FormDetail;
  onClose: () => void;
  onTask: (task: ReaderTask) => void;
}

function Reader({ form, onClose, onTask }: ReaderProps) {
  const { t } = useTranslation();
  const isAnswered = form.status === "completed";
  const readsAnswers = isAnswered && form.can.readResponse;
  const response = useQuery({ ...formResponseQuery(form.id), enabled: readsAnswers });
  return (
    <SheetDialog
      title={
        <span className="flex flex-wrap items-center gap-2.5">
          <bdi className="min-w-0 [overflow-wrap:anywhere]">{form.title}</bdi>
          <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>
        </span>
      }
      description={<Byline form={form} submittedBy={response.data?.submittedBy} />}
      onClose={onClose}
      footer={<ReaderActions form={form} onDone={onClose} onTask={onTask} />}
    >
      <div className="grid gap-4" style={clientTint(form.client.id)}>
        {form.description && (
          <p className="text-sm whitespace-pre-line text-ink-muted">
            <bdi>{form.description}</bdi>
          </p>
        )}
        {form.reviewNote && <ReviewNote note={form.reviewNote} />}
        {isAnswered && !form.can.readResponse && (
          <p className="rounded-control bg-warn-soft p-3 text-[13px] text-warn">
            {t("forms.reader.answersClosed")}
          </p>
        )}
        {response.isError && <LoadFailure error={response.error} />}
        {readsAnswers && response.isPending ? (
          <Skeleton className="h-48" />
        ) : (
          <QuestionSheet sections={form.sections} answers={response.data?.answers} />
        )}
      </div>
    </SheetDialog>
  );
}

function Byline({ form, submittedBy }: { form: FormDetail; submittedBy?: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <span className="flex flex-wrap gap-x-1.5">
      <span>
        {t("forms.reader.for")} <bdi>{form.client.name}</bdi>
      </span>
      <span aria-hidden>·</span>
      <span>
        {t("forms.reader.by")} <bdi>{form.author.name}</bdi>
      </span>
      {submittedBy && (
        <>
          <span aria-hidden>·</span>
          <span>
            {t("forms.reader.answeredBy")} <bdi>{submittedBy}</bdi>, {formatDate(form.since)}
          </span>
        </>
      )}
    </span>
  );
}

/** Why a reviewer sent it back. */
export function ReviewNote({ note }: { note: string }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-control bg-danger-soft p-3 text-[13px] whitespace-pre-line text-ink">
      <strong>{t("forms.reader.returned")}</strong> <bdi>{note}</bdi>
    </p>
  );
}
