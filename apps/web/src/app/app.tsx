import { QueryCache, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { DirectionProvider } from "@radix-ui/react-direction";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError, isUnauthorized } from "@/shared/lib/api";
import { Toaster } from "@/shared/ui/sonner";
import { AGENCY_KEY, AgencyContext } from "../shared/agency/agency-context";
import { applyBrand } from "../shared/agency/brand";
import { applyLocale, savedLocale } from "../shared/i18n/i18n";
import { initialLocale, navigatorLanguages } from "../shared/i18n/initial-locale";
import { router } from "./router";
import { useIsDark } from "../shared/theme/theme";
import { shellApi } from "@/app/shell/shell-api";

// A 401 anywhere means the session ended (expired, signed out elsewhere, password changed):
// forgetting the user sends the shell back to the sign-in page.
const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (isUnauthorized(error) && query.queryKey[0] !== "me")
        queryClient.setQueryData(["me"], null);
    },
  }),
  defaultOptions: {
    queries: { retry: (count, error) => !(error instanceof ApiRequestError) && count < 2 },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AgencyGate />
    </QueryClientProvider>
  );
}

/** Nothing renders until the host's agency is known; then the starting language is settled. */
function AgencyGate() {
  const { t, i18n } = useTranslation();
  const agency = useQuery({ queryKey: AGENCY_KEY, queryFn: shellApi.agency, staleTime: Infinity });

  useEffect(() => {
    if (!agency.data) return;
    void applyLocale(initialLocale(savedLocale(), navigatorLanguages(), agency.data.defaultLocale));
  }, [agency.data]);

  useEffect(() => {
    if (!agency.data) return;
    document.title = agency.data.name;
    applyBrand(agency.data.brand);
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
