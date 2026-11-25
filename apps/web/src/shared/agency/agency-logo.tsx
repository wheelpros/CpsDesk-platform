import { cn } from "@/shared/lib/cn";
import { useAgency, useAgencyName } from "./agency-context";
import { useIsDark } from "../theme/theme";

/** The agency's logo (its dark version in the dark theme), or its name when it has none. */
export function AgencyLogo({ className }: { className?: string }) {
  const { brand } = useAgency();
  const name = useAgencyName();
  const isDark = useIsDark();
  if (!brand.logoUrl)
    return (
      <span className={cn("text-xl font-extrabold text-brand", className)}>
        <bdi>{name}</bdi>
      </span>
    );
  return (
    <img
      src={(isDark && brand.logoDarkUrl) || brand.logoUrl}
      alt={name}
      className={cn("h-auto max-h-20 w-33 max-w-full object-contain", className)}
    />
  );
}
