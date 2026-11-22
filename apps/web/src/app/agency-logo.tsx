import { cn } from "@/shared/lib/cn";
import { useAgency, useAgencyName } from "./agency-context";

/** The agency's logo (its dark version on a dark screen), or its name when it has none. */
export function AgencyLogo({ className }: { className?: string }) {
  const { brand } = useAgency();
  const name = useAgencyName();
  if (!brand.logoUrl)
    return (
      <span dir="auto" className={cn("text-xl font-extrabold text-brand", className)}>
        {name}
      </span>
    );
  return (
    <picture>
      {brand.logoDarkUrl && (
        <source srcSet={brand.logoDarkUrl} media="(prefers-color-scheme: dark)" />
      )}
      <img
        src={brand.logoUrl}
        alt={name}
        className={cn("h-auto max-h-20 w-33 max-w-full object-contain", className)}
      />
    </picture>
  );
}
