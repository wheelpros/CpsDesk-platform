import type { MadeDemoLink } from "@cpsdesk/contracts";
import { CircleCheck, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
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

interface MadeLinkDialogProps {
  made: MadeDemoLink;
  /** It was made for a request, which changed with it. */
  answers: boolean;
  onClose: () => void;
}

/** The only time the link is on screen: neither server keeps a copy of it. */
export function MadeLinkDialog({ made: { link, url }, answers, onClose }: MadeLinkDialogProps) {
  const { t } = useTranslation();
  const [isCopied, setCopied] = useState(false);
  const { requestClose, question } = useCloseGuard({
    changed: !isCopied,
    close: onClose,
    title: t("sales.demos.made.leaveTitle"),
    body: t("sales.demos.made.leaveBody"),
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t("sales.demos.made.copied"));
    } catch {
      toast.error(t("sales.demos.made.copyFailed"));
    }
  };
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && requestClose()}>
        <DialogContent closeLabel={t("shared.close")} className="max-w-160">
          <DialogHeader>
            <DialogTitle>{t("sales.demos.made.title")}</DialogTitle>
            <DialogDescription>
              {t("sales.demos.made.body", { name: isolate(link.visitorName) })}
            </DialogDescription>
          </DialogHeader>
          <FormField label={t("sales.demos.made.label")}>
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
          {answers && (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <CircleCheck aria-hidden className="size-4.5 shrink-0 text-success" />
              {t("sales.demos.made.requestMarked")}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={requestClose}>
              {t("shared.close")}
            </Button>
            <Button type="button" onClick={() => void copy()}>
              <Copy aria-hidden />
              {t("sales.demos.made.copy")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {question}
    </>
  );
}
