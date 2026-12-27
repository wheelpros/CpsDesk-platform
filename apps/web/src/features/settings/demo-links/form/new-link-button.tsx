import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { MadeLinkDialog } from "./made-link-dialog";
import { NewLinkDialog } from "./new-link-dialog";

/** Opens the form, then shows the link it made. */
export function NewLinkButton({ usualDays }: { usualDays: number }) {
  const { t } = useTranslation();
  const [isAsking, setAsking] = useState(false);
  const [url, setUrl] = useState<string>();
  return (
    <>
      <Button onClick={() => setAsking(true)}>
        <Plus aria-hidden />
        {t("settings.demoLinks.new")}
      </Button>
      {isAsking && (
        <NewLinkDialog
          usualDays={usualDays}
          onMade={(made) => {
            setUrl(made.url);
            setAsking(false);
          }}
          onClose={() => setAsking(false)}
        />
      )}
      {url && <MadeLinkDialog url={url} onClose={() => setUrl(undefined)} />}
    </>
  );
}
