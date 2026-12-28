import type { DemoRequest } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { ShowLink } from "../demos/link/show-link";

interface NextStepProps {
  request: DemoRequest;
  onCreate: () => void;
}

/** Make the demo they asked for, or get the link of the one they have. Nothing for a closed request. */
export function NextStep({ request, onCreate }: NextStepProps) {
  const { t } = useTranslation();
  const [isShowing, setShowing] = useState(false);
  if (request.demoLinkId)
    return (
      <>
        <Button variant="secondary" onClick={() => setShowing(true)}>
          {t("sales.demos.show.action")}
        </Button>
        {isShowing && <ShowLink linkId={request.demoLinkId} onClose={() => setShowing(false)} />}
      </>
    );
  if (request.status === "closed") return null;
  return <Button onClick={onCreate}>{t("sales.requests.createDemo")}</Button>;
}
