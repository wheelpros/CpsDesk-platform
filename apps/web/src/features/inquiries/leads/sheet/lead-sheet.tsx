import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";
import { Skeleton } from "@/shared/ui/skeleton";
import { leadQuery } from "../../inquiries-queries";
import { LeadView } from "./lead-view";

interface LeadSheetProps {
  /** The lead in the address; no sheet without one. */
  leadId: string | undefined;
  onClose: () => void;
}

/** One lead over the list it was opened from, sliding in from the far side. */
export function LeadSheet({ leadId, onClose }: LeadSheetProps) {
  const { t } = useTranslation();
  const lead = useQuery({ ...leadQuery(leadId ?? ""), enabled: Boolean(leadId) });
  return (
    <Sheet open={Boolean(leadId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="end" className="w-[min(32rem,100%)]" aria-describedby={undefined}>
        {lead.data ? (
          <LeadView lead={lead.data} onClose={onClose} />
        ) : (
          <div className="grid gap-3 p-5">
            <SheetTitle className="sr-only">{t("inquiries.lead.title")}</SheetTitle>
            {lead.isError ? <LoadFailure error={lead.error} /> : <Skeleton className="h-40" />}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
