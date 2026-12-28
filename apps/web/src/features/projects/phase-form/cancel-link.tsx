import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";

/** Back to the phase, or to the project when the phase isn't saved yet. */
export function CancelLink({ projectId, phaseId }: { projectId: string; phaseId?: string }) {
  const { t } = useTranslation();
  const className = buttonVariants({ variant: "ghost" });
  return phaseId ? (
    <Link
      to="/projects/$id/phases/$phaseId"
      params={{ id: projectId, phaseId }}
      className={className}
    >
      {t("shared.cancel")}
    </Link>
  ) : (
    <Link to="/projects/$id" params={{ id: projectId }} className={className}>
      {t("shared.cancel")}
    </Link>
  );
}
