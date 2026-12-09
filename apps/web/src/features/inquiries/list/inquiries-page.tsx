import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { buttonVariants } from "@/shared/ui/button";
import { HEADER_ROW } from "@/shared/ui/header-tabs";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { LeadSheet } from "../leads/sheet/lead-sheet";
import { AllLeadsTab } from "./all-leads-tab";
import { InquiriesTab } from "./inquiries-tab";
import { InquiryStats } from "./inquiry-stats";
import { ListTabs, type ListTab } from "./list-tabs";

/** Inquiries and every lead they brought in, a tab each. A lead opens in a sheet over the list. */
export function InquiriesPage() {
  const { t } = useTranslation();
  const { tab = "inquiries", status, lead } = useSearch({ from: "/app/inquiries" });
  const navigate = useNavigate({ from: "/inquiries" });
  const manages = useCan()("inquiries.write");
  const setTab = (next: ListTab) =>
    void navigate({ search: { tab: next === "leads" ? next : undefined }, replace: true });
  const showNewLeads = () => void navigate({ search: { tab: "leads", status: "new" } });
  const setLead = (id: string | undefined) =>
    void navigate({ search: (current) => ({ ...current, lead: id }) });

  return (
    <Tabs value={tab} onValueChange={(next) => setTab(next as ListTab)} asChild>
      <section>
        <PageHeader
          title={t("nav.inquiries")}
          description={t(manages ? "inquiries.subtitle.manage" : "inquiries.subtitle.read")}
          actionsClassName={`${HEADER_ROW} items-center`}
          actions={
            <>
              <ListTabs />
              {manages && (
                <Link to="/inquiries/new" className={buttonVariants()}>
                  <Plus aria-hidden />
                  {t("inquiries.new")}
                </Link>
              )}
            </>
          }
        />
        <InquiryStats onNewLeads={showNewLeads} />
        <TabsContent value="inquiries">
          <InquiriesTab />
        </TabsContent>
        <TabsContent value="leads">
          <AllLeadsTab key={status} initialStatus={status} onOpen={setLead} />
        </TabsContent>
        <LeadSheet leadId={lead} onClose={() => setLead(undefined)} />
      </section>
    </Tabs>
  );
}
