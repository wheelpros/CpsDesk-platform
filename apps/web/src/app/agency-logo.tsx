import { cn } from "@/shared/lib/cn";
import { useAgency, useAgencyName } from "./agency-context";

interface AgencyLogoProps {
  className?: string;
  /** For a page that stays light on a dark screen, which needs the light logo. */
  lightOnly?: boolean;
}

/** The agency's logo (its dark version on a dark screen), or its name when it has none. */
export function AgencyLogo({ className, lightOnly = false }: AgencyLogoProps) {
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
      {brand.logoDarkUrl && !lightOnly && (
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
