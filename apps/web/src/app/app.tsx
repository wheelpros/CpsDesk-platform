import { QueryCache, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { DirectionProvider } from "@radix-ui/react-direction";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { api, ApiRequestError, isUnauthorized } from "@/shared/lib/api";
import { AgencyContext } from "./agency-context";
import { applyBrand } from "./brand";
import { applyLocale, savedLocale } from "./i18n";
import { router } from "./router";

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

/** Nothing renders until the host's agency is known; its default language applies unless the viewer chose one. */
function AgencyGate() {
  const { t, i18n } = useTranslation();
  const agency = useQuery({ queryKey: ["agency"], queryFn: api.agency, staleTime: Infinity });

  useEffect(() => {
    if (agency.data) void applyLocale(savedLocale() ?? agency.data.defaultLocale);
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
      </DirectionProvider>
    </AgencyContext.Provider>
  );
}

function CenteredMessage({ children, role }: { children: React.ReactNode; role?: "alert" }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center text-ink-muted" role={role}>
      <p className="max-w-md">{children}</p>
    </div>
  );
}
