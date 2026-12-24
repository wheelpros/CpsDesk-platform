import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

/** The last chance to keep the answers, inside the pop-up that deletes them. */
export function ExportFirst({ href }: { href: string }) {
  const { t } = useTranslation();
  return (
    <Button variant="secondary" className="justify-self-start" asChild>
      <a href={href} download>
        <Download aria-hidden />
        {t("forms.delete.exportFirst")}
      </a>
    </Button>
  );
}
