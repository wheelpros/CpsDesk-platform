import type { AuditChange } from "@cpsdesk/contracts";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { permissionLabel } from "@/features/settings/permissions/permission-groups";
import { formatChange, isTypedText } from "./change-format";

function Value({ change, value }: { change: AuditChange; value: unknown }) {
  const { t, i18n } = useTranslation();
  const text = formatChange(change.kind, value, t, i18n.language);
  if (text === null) return <span className="text-ink-faint">{t("tracking.none")}</span>;
  return isTypedText(change.kind) ? <bdi>{text}</bdi> : <>{text}</>;
}

const labelKey = ({ kind, field }: AuditChange) =>
  kind.kind === "permission" ? permissionLabel(field) : `tracking.fields.${field}`;

/** What changed: each field with its value before and after, an arrow between. */
export function ChangeTable({ changes }: { changes: readonly AuditChange[] }) {
  const { t } = useTranslation();
  if (changes.length === 0) return <p className="text-ink-muted">{t("tracking.nothing")}</p>;
  return (
    <table className="w-full text-start text-sm">
      <caption className="sr-only">{t("tracking.changed")}</caption>
      <thead className="text-xs text-ink-muted">
        <tr>
          <th scope="col" className="pb-1.5 text-start font-bold">
            {t("tracking.field")}
          </th>
          <th scope="col" className="pb-1.5 text-start font-bold">
            {t("tracking.before")}
          </th>
          <td aria-hidden />
          <th scope="col" className="pb-1.5 text-start font-bold">
            {t("tracking.after")}
          </th>
        </tr>
      </thead>
      <tbody>
        {changes.map((change) => (
          <tr key={change.field} className="border-t border-line align-top">
            <th scope="row" className="py-2 pe-3 text-start font-bold text-ink-muted">
              {t(labelKey(change), { defaultValue: change.field })}
            </th>
            <td className="py-2 pe-2 text-start text-ink-muted">
              <Value change={change} value={change.before} />
            </td>
            <td aria-hidden className="w-6 py-2 text-ink-faint">
              <ArrowRight className="size-4 rtl:-scale-x-100" />
            </td>
            <td className="py-2 text-start font-bold text-ink">
              <Value change={change} value={change.after} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
