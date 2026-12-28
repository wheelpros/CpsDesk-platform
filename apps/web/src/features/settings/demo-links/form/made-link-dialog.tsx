import { Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { useCloseGuard } from "@/shared/ui/use-close-guard";

/** The only time the link is on screen: the server keeps no copy of it. */
export function MadeLinkDialog({ url, onClose }: { url: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [isCopied, setCopied] = useState(false);
  const { requestClose, question } = useCloseGuard({
    changed: !isCopied,
    close: onClose,
    title: t("settings.demoLinks.made.leaveTitle"),
    body: t("settings.demoLinks.made.leaveBody"),
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t("settings.demoLinks.made.copied"));
    } catch {
      toast.error(t("settings.demoLinks.made.copyFailed"));
    }
  };
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && requestClose()}>
        <DialogContent closeLabel={t("shared.close")}>
          <DialogHeader>
            <DialogTitle>{t("settings.demoLinks.made.title")}</DialogTitle>
            <DialogDescription>{t("settings.demoLinks.made.body")}</DialogDescription>
          </DialogHeader>
          <div data-clarity-mask="true">
            <FormField label={t("settings.demoLinks.made.label")}>
              {({ id }) => (
                <Input
                  id={id}
                  dir="ltr"
                  readOnly
                  value={url}
                  onFocus={(event) => event.target.select()}
                  onCopy={() => setCopied(true)}
                />
              )}
            </FormField>
          </div>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={requestClose}>
              {t("shared.close")}
            </Button>
            <Button type="button" onClick={() => void copy()}>
              <Copy aria-hidden />
              {t("settings.demoLinks.made.copy")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {question}
    </>
  );
}
