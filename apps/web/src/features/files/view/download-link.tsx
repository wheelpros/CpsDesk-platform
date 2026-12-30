import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface DownloadLinkProps {
  url: string;
  name: string;
  onClick?: () => void;
}

export function DownloadLink({ url, name, onClick }: DownloadLinkProps) {
  const { t } = useTranslation();
  return (
    <Button asChild variant="ghost" size="icon">
      <a href={url} onClick={onClick} aria-label={t("files.download", { name })}>
        <Download aria-hidden />
      </a>
    </Button>
  );
}
