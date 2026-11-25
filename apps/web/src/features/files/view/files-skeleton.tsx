import { Skeleton } from "@/shared/ui/skeleton";

export function FilesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] tablet:gap-3">
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-60 rounded-panel" />
      ))}
    </div>
  );
}
