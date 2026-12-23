import type { FormSummary } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import type { CollectionView } from "@/shared/ui/view-switch";
import { STATUS_PILL } from "../common/form-status";
import { clientTint } from "../common/form-tint";
import { sinceText } from "../common/since";
import { FormCollection, type ListedForm } from "../list/form-collection";
import { FormRowMenu } from "../reader/form-row-menu";
import { FormsTable } from "./forms-table";

interface StaffFormsListProps {
  forms: readonly FormSummary[];
  view: CollectionView;
  onOpen: (id: string) => void;
}

/** One list in the order the server gives: cards, or a table that turns into rows on a phone. */
export function StaffFormsList({ forms, view, onOpen }: StaffFormsListProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const timeOf = useTimeOf();
  if (view === "list" && !isPhone) {
    return <FormsTable forms={forms} timeOf={timeOf} onOpen={onOpen} />;
  }
  const toListed = (form: FormSummary): ListedForm => ({
    ...form,
    answered: form.status === "completed",
    tint: clientTint(form.client.id),
    cardNote: <bdi>{form.client.name}</bdi>,
    rowNote: (
      <>
        <bdi>{form.client.name}</bdi> · <bdi>{form.author.name}</bdi>
      </>
    ),
    time: timeOf(form),
    pill: <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>,
    // On a phone the open form's action bar has them all.
    menu: isPhone ? undefined : <FormRowMenu form={form} onOpen={() => onOpen(form.id)} />,
  });
  return (
    <FormCollection
      forms={forms.map(toListed)}
      view={view}
      label={t("forms.title")}
      onOpen={onOpen}
    />
  );
}

/** When it was answered, or how long it has been where it is. */
function useTimeOf() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (form: FormSummary) =>
    form.status === "completed" ? formatDate(form.since) : sinceText(form.since, t);
}
