import type { FormSummary } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { STATUS_PILL } from "../common/form-status";

interface FormsTableProps {
  forms: readonly FormSummary[];
  timeOf: (form: FormSummary) => string;
  onOpen: (id: string) => void;
}

export function FormsTable({ forms, timeOf, onOpen }: FormsTableProps) {
  const { t } = useTranslation();
  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface">
      <Table aria-label={t("forms.title")}>
        <TableHeader>
          <TableRow>
            <TableHead>{t("forms.columns.form")}</TableHead>
            <TableHead>{t("forms.columns.client")}</TableHead>
            <TableHead>{t("forms.columns.since")}</TableHead>
            <TableHead>{t("forms.columns.status")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {forms.map((form) => (
            <TableRow key={form.id}>
              <TableCell>
                <button
                  type="button"
                  onClick={() => onOpen(form.id)}
                  className="text-start font-bold [overflow-wrap:anywhere] underline-offset-4 hover:underline focus-visible:underline"
                >
                  <bdi>{form.title}</bdi>
                </button>
                <span className="block text-xs text-ink-muted">
                  <bdi>{form.author.name}</bdi>
                </span>
              </TableCell>
              <TableCell>
                <bdi>{form.client.name}</bdi>
              </TableCell>
              <TableCell className="whitespace-nowrap text-ink-muted">{timeOf(form)}</TableCell>
              <TableCell>
                <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
