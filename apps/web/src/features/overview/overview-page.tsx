import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/app/agency-context";
import { useCan } from "@/features/auth/use-session";
import { clientPageQuery } from "@/features/clients/clients-queries";

export function OverviewPage() {
  const { t, i18n } = useTranslation();
  const agency = useAgency();
  const can = useCan();
  const clients = useQuery({
    ...clientPageQuery({ page: 1, search: "" }),
    enabled: can("clients.details"),
  });
  const agencyName = i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t("nav.dashboard")}</h1>
      <p className="mt-2 text-ink-muted">{t("overview.welcome", { agency: agencyName })}</p>
      {clients.data && (
        <p className="mt-6 text-lg">{t("overview.clientCount", { count: clients.data.total })}</p>
      )}
    </section>
  );
}
