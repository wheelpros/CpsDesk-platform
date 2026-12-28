import type { ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AssignmentNote } from "@/shared/team/assignment-note";
import { Button } from "@/shared/ui/button";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormBar } from "@/shared/ui/form-bar";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { ownPartProblem } from "./own-part-problem";
import { OwnWorkFields } from "./own-work-fields";
import type { partNotice } from "./notice/part-notice";
import { PartNoticeLine } from "./notice/part-notice-line";
import type { OwnPartWork } from "./use-own-part";

interface OwnPartFormProps extends Pick<
  Parameters<typeof OwnWorkFields>[0],
  "part" | "statuses" | "missing"
> {
  work: OwnPartWork;
  assignmentNote: string | null;
  notice: ReturnType<typeof partNotice>;
  /** The link back, without saving. */
  cancel: ReactNode;
  /** The inputs they were given, while these are open. */
  children: ReactNode;
}

/** The Edit page of someone on a post or a phase: only their own inputs, and how their part is going. */
export function OwnPartForm(props: OwnPartFormProps) {
  const { work, assignmentNote, notice, cancel, children, ...own } = props;
  const { t, i18n } = useTranslation();
  const problem = ownPartProblem(work.error, t, i18n.language);
  return (
    <FormProvider {...work.form}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          work.submit();
        }}
        className="grid max-w-3xl gap-5 pb-24 tablet:pb-0"
      >
        <DetailPanel id="own-inputs" title={t("workInputs.yours")}>
          <div className="grid gap-5">
            <AssignmentNote note={assignmentNote} />
            {notice && <PartNoticeLine notice={notice} />}
            {children}
            <OwnWorkFields {...own} work={work} />
          </div>
        </DetailPanel>
        {problem && <FormAlert>{problem}</FormAlert>}
        <FormBar start={cancel}>
          <Button type="submit" disabled={work.pending} aria-busy={work.pending}>
            {t("workForm.saveChanges")}
          </Button>
        </FormBar>
        <LeaveDialog when={work.unsaved.isUnsaved} />
      </form>
    </FormProvider>
  );
}
