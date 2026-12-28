import type { SentDemo } from "@cpsdesk/contracts";
import { CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LinkDetails } from "../link/link-details";
import { LinkWindow } from "../link/link-window";

interface MadeLinkDialogProps {
  made: SentDemo;
  /** It was made for a request, which changed with it. */
  answers: boolean;
  onClose: () => void;
}

export function MadeLinkDialog({ made, answers, onClose }: MadeLinkDialogProps) {
  const { t } = useTranslation();
  const { link, url, request } = made;
  return (
    <LinkWindow title={t("sales.demos.made.title")} onClose={onClose}>
      {answers && (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <CircleCheck aria-hidden className="size-4.5 shrink-0 text-success" />
          {t("sales.demos.made.requestMarked")}
        </p>
      )}
      <LinkDetails
        linkId={link.id}
        saved={{ url, visitorName: request.name, email: request.email }}
        onClose={onClose}
      />
    </LinkWindow>
  );
}
