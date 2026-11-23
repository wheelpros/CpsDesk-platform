import { Skeleton } from "@/shared/ui/skeleton";

/** Stands in for the donut and the cards while they load, at their size, so nothing jumps. */
export function OverviewSkeleton() {
  return (
    <div aria-hidden className="mb-5.5 grid gap-4 wide:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Skeleton className="h-50 rounded-panel" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, card) => (
          <Skeleton key={card} className="h-24 rounded-panel" />
        ))}
      </div>
    </div>
  );
}
