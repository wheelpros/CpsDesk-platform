import { Skeleton } from "@/shared/ui/skeleton";

/** Stands in for the KPI row and the status bar while they load, at their size, so nothing jumps. */
export function OverviewSkeleton() {
  return (
    <div aria-hidden className="mb-5.5 grid gap-4">
      <div className="grid grid-cols-2 gap-3 wide:grid-cols-4">
        {Array.from({ length: 4 }, (_, card) => (
          <Skeleton key={card} className="h-32 rounded-panel" />
        ))}
      </div>
      <Skeleton className="h-32 rounded-panel" />
    </div>
  );
}
