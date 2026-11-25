import { Skeleton } from "@/shared/ui/skeleton";

export function FormsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 tablet:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))]">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-56 rounded-card" />
      ))}
    </div>
  );
}
