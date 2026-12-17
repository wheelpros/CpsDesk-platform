import { useQuery } from "@tanstack/react-query";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { policyQuery } from "./director-api";
import { PolicyCard } from "./policy/policy-card";
import { TeamConnections } from "./team-connections";

/** Which apps staff may connect, and everyone's connections. */
export function ConnectedAppsSection() {
  const policy = useQuery(policyQuery);
  if (policy.isPending) return <LoadingRows />;
  if (policy.isError) return <LoadFailure error={policy.error} />;
  return (
    <div className="grid gap-5">
      {/* A new revision starts the form from what is now saved. */}
      <PolicyCard key={policy.data.revision} policy={policy.data} />
      <TeamConnections policy={policy.data} />
    </div>
  );
}
