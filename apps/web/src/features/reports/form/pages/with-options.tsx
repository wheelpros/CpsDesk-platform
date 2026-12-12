import type { ReportOptions } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { reportOptionsQuery } from "../../reports-queries";

export interface WithOptionsProps {
  right: keyof ReportOptions["can"];
  children: (options: ReportOptions) => ReactNode;
}

/** A form once its choices are in, for those allowed to use it. */
export function WithOptions({ right, children }: WithOptionsProps) {
  const options = useQuery(reportOptionsQuery);
  if (options.data) {
    return options.data.can[right] ? children(options.data) : <LoadFailure status={403} />;
  }
  if (options.isError) return <LoadFailure error={options.error} />;
  return <Skeleton className="h-96 rounded-panel" />;
}
