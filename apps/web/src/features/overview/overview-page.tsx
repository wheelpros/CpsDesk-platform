import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/shared/lib/api";
import { useAgency } from "@/app/agency-context";
import { useCan } from "@/features/auth/use-session";

export function OverviewPage() {
  const { t, i18n } = useTranslation();
  const agency = useAgency();
  const can = useCan();
  const clients = useQuery({
    queryKey: ["clients"],
    queryFn: api.clients,
    enabled: can("clients.details"),
  });
  const agencyName = i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t("overview.title")}</h1>
      <p className="mt-2 text-ink-muted">{t("overview.welcome", { agency: agencyName })}</p>
      {clients.data && (
        <p className="mt-6 text-lg">{t("overview.clientCount", { count: clients.data.length })}</p>
      )}
    </section>
  );
}
