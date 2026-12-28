import type { SavedDemoLink } from "@cpsdesk/contracts";
import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { EmailLinkButton } from "./email-link-button";

interface LinkDetailsProps {
  linkId: string;
  saved: SavedDemoLink;
  onClose: () => void;
}

/** A visitor's personal link, with the two ways to get it to them. */
export function LinkDetails({ linkId, saved, onClose }: LinkDetailsProps) {
  const { t } = useTranslation();
  const { url, visitorName, email } = saved;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("sales.demos.link.copied"));
    } catch {
      toast.error(t("sales.demos.link.copyFailed"));
    }
  };
  return (
    <>
      <p className="text-sm text-ink-muted wrap-anywhere">
        {t("sales.demos.link.body", { name: isolate(visitorName), email: isolate(email) })}
      </p>
      <FormField label={t("sales.demos.link.label")}>
        {({ id }) => (
          <Input
            id={id}
            dir="ltr"
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
          />
        )}
      </FormField>
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t("shared.close")}
        </Button>
        <EmailLinkButton linkId={linkId} email={email} />
        <Button type="button" onClick={() => void copy()}>
          <Copy aria-hidden />
          {t("sales.demos.link.copy")}
        </Button>
      </DialogFooter>
    </>
  );
}
