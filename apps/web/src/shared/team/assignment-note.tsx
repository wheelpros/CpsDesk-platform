import { useTranslation } from "react-i18next";

/** What the phase or post's editor asked of someone; nothing when they asked nothing. */
export function AssignmentNote({ note }: { note: string | null }) {
  const { t } = useTranslation();
  if (!note) return null;
  return (
    <p className="text-sm whitespace-pre-wrap">
      <strong>{t("workTeam.assignmentNote")} </strong>
      <bdi>{note}</bdi>
    </p>
  );
}
