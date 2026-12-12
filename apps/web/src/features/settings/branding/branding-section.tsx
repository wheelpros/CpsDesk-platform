import { useQuery } from "@tanstack/react-query";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { brandingQuery } from "./branding-api";
import { ColorCard } from "./color-card";
import { LogoCard } from "./logo-card";

/** The logos and colour the portal and its emails wear. */
export function BrandingSection() {
  const branding = useQuery(brandingQuery);
  if (branding.isPending) return <Skeleton className="h-80 rounded-panel" />;
  if (branding.isError) return <LoadFailure error={branding.error} />;
  return (
    <div className="grid gap-6">
      <LogoCard branding={branding.data} />
      <ColorCard key={branding.data.color ?? ""} saved={branding.data.color} />
    </div>
  );
}
