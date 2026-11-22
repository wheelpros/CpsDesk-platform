import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { PageHeader } from "@/shared/ui/page-header";
import { ClientsPanel } from "./clients-panel";
import { InviteClientDialog } from "./invite-client-dialog";
import { PendingSignUpsPanel } from "./pending-sign-ups-panel";

/**
 * Clients Management, as the original clients-management.html: waiting
 * sign-ups on top, the clients below. One search box filters both.
 */
export function ClientsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const [typed, setTyped] = useState("");
  const search = useDebouncedValue(typed.trim());
  const decides = can("clients.approve");
  const seesAll = can("clients.view_all");

  return (
    <section>
      <PageHeader
        title={t("nav.clientsManagement")}
        description={t(
          decides
            ? "clients.subtitle.approve"
            : seesAll
              ? "clients.subtitle.all"
              : "clients.subtitle.mine",
        )}
        actions={decides && <InviteClientDialog />}
      />
      {(decides || seesAll) && <PendingSignUpsPanel search={search} decides={decides} />}
      <ClientsPanel
        typed={typed}
        search={search}
        onSearch={setTyped}
        canDelete={can("clients.delete")}
      />
    </section>
  );
}
