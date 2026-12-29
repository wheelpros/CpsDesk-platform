import { lazy, Suspense } from "react";
import { RequireSignIn } from "@/features/auth/require-sign-in";
import { UploadsProvider } from "@/features/files/upload/uploads-context";
import { useAgency } from "@/shared/agency/agency-context";
import { Shell } from "./shell";

/** On the sales desk only, so agencies never download it. */
const SalesShell = lazy(async () => ({
  default: (await import("./sales/sales-shell")).SalesShell,
}));

/** What surrounds every signed-in page. Signed out, RequireSignIn sends the person to sign in. */
export function SiteShell() {
  const { salesDesk } = useAgency();
  return (
    <RequireSignIn>
      {salesDesk ? (
        <Suspense>
          <SalesShell />
        </Suspense>
      ) : (
        <UploadsProvider>
          <Shell />
        </UploadsProvider>
      )}
    </RequireSignIn>
  );
}
