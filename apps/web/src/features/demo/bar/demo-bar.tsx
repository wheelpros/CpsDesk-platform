import { useAgency } from "@/shared/agency/agency-context";
import { DemoSwitcher } from "../accounts/demo-switcher";
import { PrivateDemoStatus } from "./private-demo-status";

/** Demo sites only, above every page: whose eyes you look through, and in a private demo what is left of it. */
export function DemoBar() {
  const { demoCopy } = useAgency();
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 rounded-panel border border-line bg-brand-soft px-4 py-2.5 text-sm text-ink">
      <DemoSwitcher />
      {demoCopy && <PrivateDemoStatus copy={demoCopy} />}
    </div>
  );
}
