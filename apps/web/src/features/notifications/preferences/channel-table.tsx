import { EMAIL_CATEGORIES, type NotificationPreferences } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Switch } from "@/shared/ui/switch";
import { CategoryIcon } from "../page/row/category-icon";

type Channel = "email" | "push";
type Row = NotificationPreferences["categories"][number];

interface ChannelTableProps {
  rows: readonly Row[];
  onChange: (row: Row) => void;
}

function ChannelCell({
  row,
  channel,
  onChange,
}: { row: Row; channel: Channel } & Pick<ChannelTableProps, "onChange">) {
  const { t } = useTranslation();
  const category = t(`notifications.categories.${row.category}`);
  if (channel === "email" && !EMAIL_CATEGORIES.includes(row.category)) {
    return (
      <td className="px-2 py-3 text-center text-ink-faint">
        <span aria-hidden>—</span>
        <span className="sr-only">{t("notifications.preferences.noEmail")}</span>
      </td>
    );
  }
  return (
    <td className="px-2 py-3 text-center">
      <Switch
        checked={row[channel]}
        onCheckedChange={(on) => onChange({ ...row, [channel]: on })}
        aria-label={t(`notifications.preferences.${channel}For`, { category })}
      />
    </td>
  );
}

/** Email and push for each category the person can receive; the portal always shows them. */
export function ChannelTable({ rows, onChange }: ChannelTableProps) {
  const { t } = useTranslation();
  return (
    <table className="w-full border-collapse text-start">
      <thead>
        <tr className="text-xs text-ink-muted">
          <th scope="col" className="py-2 text-start font-bold">
            {t("notifications.preferences.portalAlways")}
          </th>
          <th scope="col" className="w-18 px-2 py-2 font-bold">
            {t("notifications.preferences.email")}
          </th>
          <th scope="col" className="w-18 px-2 py-2 font-bold">
            {t("notifications.preferences.push")}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.category} className="border-t border-line">
            <th scope="row" className="py-3 text-start font-normal">
              <span className="flex items-center gap-3">
                <CategoryIcon category={row.category} />
                <span className="grid">
                  <span className="font-bold">{t(`notifications.categories.${row.category}`)}</span>
                  <span className="text-xs text-ink-muted">
                    {t(`notifications.preferences.hints.${row.category}`)}
                  </span>
                </span>
              </span>
            </th>
            <ChannelCell row={row} channel="email" onChange={onChange} />
            <ChannelCell row={row} channel="push" onChange={onChange} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
