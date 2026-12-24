import { useTranslation } from "react-i18next";

/** Shown where the list was rebuilt after some notices had been cleared. */
export function IncompleteListNote() {
  const { t } = useTranslation();
  return (
    <p className="rounded-control bg-warn-soft p-3 text-[13px] text-warn">
      {t("announcements.sent.incomplete")}
    </p>
  );
}
