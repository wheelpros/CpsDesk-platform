import type { LeadDetail } from "@cpsdesk/contracts";
import { Copy, Mail, Phone, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { LeadSection } from "./lead-section";

/** Email and phone, each with a way to reach them and a copy button. */
export function LeadContact({ lead }: { lead: LeadDetail }) {
  const { t } = useTranslation();
  return (
    <LeadSection title={t("inquiries.lead.contact")}>
      <ContactRow
        icon={Mail}
        value={lead.email}
        href={lead.email && `mailto:${lead.email}`}
        action={t("inquiries.lead.email")}
        none={t("inquiries.lead.noEmail")}
      />
      <ContactRow
        icon={Phone}
        value={lead.phone}
        href={lead.phone && `tel:${lead.phone.replace(/[^\d+]/g, "")}`}
        action={t("inquiries.lead.call")}
        none={t("inquiries.lead.noPhone")}
      />
    </LeadSection>
  );
}

interface ContactRowProps {
  icon: LucideIcon;
  value: string | null;
  href: string | null;
  action: string;
  none: string;
}

function ContactRow({ icon: Icon, value, href, action, none }: ContactRowProps) {
  const { t } = useTranslation();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value ?? "");
      toast.success(t("inquiries.lead.copied"));
    } catch {
      toast.error(t("inquiries.link.copyFailed"));
    }
  };
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden />
      {value && href ? (
        <>
          <span className="min-w-0 flex-1 truncate text-start">
            <span dir="ltr">{value}</span>
          </span>
          <a href={href} className={buttonVariants({ size: "sm", variant: "secondary" })}>
            {action}
          </a>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => void copy()}
            aria-label={t("inquiries.lead.copy")}
          >
            <Copy aria-hidden />
          </Button>
        </>
      ) : (
        <span className="text-ink-muted">{none}</span>
      )}
    </div>
  );
}
