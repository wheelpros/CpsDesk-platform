import { Skeleton } from "@/shared/ui/skeleton";

/** Stands in for the status ring and the KPIs while they load, at their size, so nothing jumps. */
export function OverviewSkeleton() {
  return (
    <div aria-hidden className="mb-5.5 grid gap-4 xl:grid-cols-2">
      <Skeleton className="h-48 rounded-panel tablet:h-60.5" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, card) => (
          <Skeleton key={card} className="h-28 rounded-panel" />
        ))}
      </div>
    </div>
  );
}
