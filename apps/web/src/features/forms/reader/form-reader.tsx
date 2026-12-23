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

/**
 * A form as staff read it, with what they may do about it. One pop-up stays
 * open from the first moment: its content arrives in it, and what needs an
 * answer first opens on top.
 */
export function FormReader({ id, onClose }: FormReaderProps) {
  const { t } = useTranslation();
  const query = useQuery(formQuery(id));
  const [task, setTask] = useState<ReaderTask | null>(null);
  const form = query.data;
  return (
    <>
      <SheetDialog
        title={form ? <ReaderTitle form={form} /> : t("forms.reader.title")}
        description={form && <Byline form={form} />}
        onClose={onClose}
        actions={form && <ReaderActions form={form} onDone={onClose} onTask={setTask} />}
      >
        {form ? (
          <ReaderBody form={form} />
        ) : query.isError ? (
          <LoadFailure error={query.error} />
        ) : (
          <Skeleton className="h-60" />
        )}
      </SheetDialog>
      {form && task && (
        <TaskDialog task={task} form={form} onClose={() => setTask(null)} onDone={onClose} />
      )}
    </>
  );
}

const TASK_DIALOGS = {
  return: ReturnDialog,
  withdraw: WithdrawDialog,
  delete: DeleteFormDialog,
  edit: EditReleasedDialog,
} satisfies Record<ReaderTask, unknown>;

interface TaskDialogProps {
  task: ReaderTask;
  form: FormDetail;
  onClose: () => void;
  onDone: () => void;
}

function TaskDialog({ task, ...dialog }: TaskDialogProps) {
  const Dialog = TASK_DIALOGS[task];
  return <Dialog {...dialog} />;
}

const readsAnswers = (form: FormDetail) => form.status === "completed" && form.can.readResponse;

const useAnswers = (form: FormDetail) =>
  useQuery({ ...formResponseQuery(form.id), enabled: readsAnswers(form) });

function ReaderTitle({ form }: { form: FormDetail }) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap items-center gap-2.5">
      <bdi className="min-w-0 [overflow-wrap:anywhere]">{form.title}</bdi>
      <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>
    </span>
  );
}

function ReaderBody({ form }: { form: FormDetail }) {
  const { t } = useTranslation();
  const response = useAnswers(form);
  return (
    <div className="grid gap-4" style={clientTint(form.client.id)}>
      {form.description && (
        <p className="text-sm whitespace-pre-line text-ink-muted">
          <bdi>{form.description}</bdi>
        </p>
      )}
      {form.reviewNote && <ReviewNote note={form.reviewNote} />}
      {form.status === "completed" && !form.can.readResponse && (
        <p className="rounded-control bg-warn-soft p-3 text-[13px] text-warn">
          {t("forms.reader.answersClosed")}
        </p>
      )}
      {response.isError && <LoadFailure error={response.error} />}
      {readsAnswers(form) && response.isPending ? (
        <Skeleton className="h-48" />
      ) : (
        <QuestionSheet sections={form.sections} answers={response.data?.answers} />
      )}
    </div>
  );
}

function Byline({ form }: { form: FormDetail }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const submittedBy = useAnswers(form).data?.submittedBy;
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
