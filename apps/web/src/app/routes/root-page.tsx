import { Outlet } from "@tanstack/react-router";
import { DemoEnded } from "@/features/demo/visitor/demo-closed";
import { useAgency } from "@/shared/agency/agency-context";

/** Every page, unless the address is a visitor's demo that is over. */
export function RootPage() {
  const { demoCopy } = useAgency();
  return demoCopy?.ended ? <DemoEnded contactUrl={demoCopy.contactUrl} /> : <Outlet />;
}
