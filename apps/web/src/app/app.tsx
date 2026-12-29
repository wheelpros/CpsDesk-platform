import { queryOptions, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { DirectionProvider } from "@radix-ui/react-direction";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Toaster } from "@/shared/ui/sonner";
import { AGENCY_KEY, AgencyContext } from "../shared/agency/agency-context";
import { applyBrand } from "../shared/agency/brand";
import { applyTabIcon } from "../shared/agency/tab-icon";
import { router } from "./router";
import { useIsDark } from "../shared/theme/theme";
import { createQueryClient } from "./query-client";
import { openAgency } from "./load-agency";

const agencyQuery = queryOptions({
  queryKey: AGENCY_KEY,
  queryFn: openAgency,
  staleTime: Infinity,
  // By the first render it may have failed for good: its retries are done by then.
  retryOnMount: false,
});

const queryClient = createQueryClient();
// Asked for at once, while main.tsx still waits for the language's texts.
void queryClient.prefetchQuery(agencyQuery);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AgencyGate />
    </QueryClientProvider>
  );
}

/** Nothing renders until the host's agency is known and the starting language settled. */
function AgencyGate() {
  const { t, i18n } = useTranslation();
  const agency = useQuery(agencyQuery);

  useEffect(() => {
    if (!agency.data) return;
    applyBrand(agency.data.brand);
    applyTabIcon(agency.data);
  }, [agency.data]);

  if (agency.isPending) return <CenteredMessage>{t("loading")}</CenteredMessage>;
  if (agency.isError) {
    const isUnknown = agency.error instanceof ApiRequestError && agency.error.status === 404;
    return (
      <CenteredMessage role="alert">
        {t(isUnknown ? "errors.unknownAgency" : "errors.loadFailed")}
      </CenteredMessage>
    );
  }
  return (
    <AgencyContext.Provider value={agency.data}>
      <DirectionProvider dir={i18n.dir()}>
        <RouterProvider router={router} context={{ queryClient }} />
        <AppToaster dir={i18n.dir()} />
      </DirectionProvider>
    </AgencyContext.Provider>
  );
}

function AppToaster({ dir }: { dir: "ltr" | "rtl" }) {
  const { t } = useTranslation();
  const dark = useIsDark();
  return (
    <Toaster
      theme={dark ? "dark" : "light"}
      dir={dir}
      containerAriaLabel={t("nav.notifications")}
    />
  );
}

function CenteredMessage({ children, role }: { children: React.ReactNode; role?: "alert" }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center text-ink-muted" role={role}>
      <p className="max-w-md">{children}</p>
    </div>
  );
}
