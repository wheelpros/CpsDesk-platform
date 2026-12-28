import { useMutation } from "@tanstack/react-query";
import { Check, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { demoError } from "../demo-error";
import { demosApi } from "../demos-api";

interface EmailLinkButtonProps {
  linkId: string;
  email: string;
}

/** Sends the link to the visitor's address, once each time the window is open. */
export function EmailLinkButton({ linkId, email }: EmailLinkButtonProps) {
  const { t } = useTranslation();
  const sending = useMutation({
    mutationFn: () => demosApi.email(linkId),
    onSuccess: () => toast.success(t("sales.demos.link.emailedTo", { email: isolate(email) })),
    onError: (error) => toast.error(demoError(error, t)),
  });
  const Icon = sending.isSuccess ? Check : Mail;
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={sending.isPending || sending.isSuccess}
      onClick={() => sending.mutate()}
    >
      <Icon aria-hidden />
      {t(sending.isSuccess ? "sales.demos.link.emailed" : "sales.demos.link.email")}
    </Button>
  );
}
