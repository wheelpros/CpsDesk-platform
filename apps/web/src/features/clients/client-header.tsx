import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Card } from "@/shared/ui/card";

interface ClientHeaderProps {
  name: string;
  photoUrl?: string | null;
  subtitle: string;
  badge: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

/** The top panel of a client's page: logo, photo or initial, company, when they joined, status and actions. */
export function ClientHeader({
  name,
  photoUrl,
  subtitle,
  badge,
  actions,
  children,
}: ClientHeaderProps) {
  return (
    <Card className="mb-5.5">
      <div className="flex flex-wrap items-center gap-4 px-4 py-5.5 tablet:px-6">
        <Avatar size="lg">
          {photoUrl && <AvatarImage src={photoUrl} alt="" />}
          <AvatarFallback>{initialOf(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-40 flex-1">
          <h2 className="text-xl font-bold">
            <bdi>{name}</bdi>
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">{subtitle}</p>
        </div>
        {badge}
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}
