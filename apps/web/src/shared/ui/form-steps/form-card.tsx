import type { ReactNode } from "react";
import { Card } from "@/shared/ui/card";

interface FormCardProps {
  id?: string;
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}

/** One card of a stepped form, with an optional titled header. */
export function FormCard({ id, title, aside, children }: FormCardProps) {
  return (
    <Card aria-labelledby={title ? id : undefined}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 tablet:px-6">
          <h3 id={id} className="text-[16px] font-bold">
            {title}
          </h3>
          {aside}
        </div>
      )}
      <div className="grid gap-4.5 px-4 py-5 tablet:px-6">{children}</div>
    </Card>
  );
}
