import type { DemoRequest } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";

interface NextStepProps {
  request: DemoRequest;
  onCreate: () => void;
}

/** Make the demo they asked for, or see the one they have. Nothing for a closed request. */
export function NextStep({ request, onCreate }: NextStepProps) {
  const { t } = useTranslation();
  if (request.demoLinkId)
    return (
      <Link to="/demo-links" className={buttonVariants({ variant: "secondary" })}>
        {t("sales.requests.seeDemo")}
      </Link>
    );
  if (request.status === "closed") return null;
  return <Button onClick={onCreate}>{t("sales.requests.createDemo")}</Button>;
}
